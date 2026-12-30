import { TokenSvcApiError, toApiError } from './errors.js';
const RETRYABLE_STATUSES = new Set([429, 502, 503, 504]);
export const NON_RETRYABLE_429_CODES = new Set([
    'METER_HARD_CAP_EXCEEDED',
    'CREDIT_LIMIT_EXCEEDED',
    'HARD_CAP_EXCEEDED',
]);
const MAX_RETRY_DELAY_MS = 30_000;
function parseRetryAfterMs(headerVal) {
    if (!headerVal)
        return null;
    const trimmed = headerVal.trim();
    if (/^\d+(\.\d+)?$/.test(trimmed)) {
        const secs = Number(trimmed);
        if (Number.isFinite(secs) && secs >= 0) {
            return Math.min(secs * 1000, MAX_RETRY_DELAY_MS);
        }
    }
    const dateMs = Date.parse(trimmed);
    if (!Number.isNaN(dateMs)) {
        return Math.min(Math.max(0, dateMs - Date.now()), MAX_RETRY_DELAY_MS);
    }
    return null;
}
function hasBodyIdempotencyKey(body) {
    if (typeof body !== 'object' || body === null)
        return false;
    const maybeKey = body.idempotencyKey;
    return typeof maybeKey === 'string' && maybeKey.trim().length > 0;
}
function isRetrySafe(method, body, reqOpts) {
    const upper = method.toUpperCase();
    if (upper === 'GET' || upper === 'HEAD' || upper === 'OPTIONS')
        return true;
    if (reqOpts?.idempotencyKey && reqOpts.idempotencyKey.trim().length > 0)
        return true;
    return hasBodyIdempotencyKey(body);
}
function sleep(ms, signal) {
    return new Promise((resolve, reject) => {
        if (signal?.aborted) {
            reject(signal.reason ?? new DOMException('Aborted', 'AbortError'));
            return;
        }
        const timer = setTimeout(() => {
            signal?.removeEventListener('abort', onAbort);
            resolve();
        }, ms);
        const onAbort = () => {
            clearTimeout(timer);
            reject(signal?.reason ?? new DOMException('Aborted', 'AbortError'));
        };
        signal?.addEventListener('abort', onAbort, { once: true });
    });
}
function combineSignals(callerSignal, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(new DOMException('Request timed out', 'AbortError')), timeoutMs);
    const onCallerAbort = () => {
        controller.abort(callerSignal?.reason ?? new DOMException('Aborted', 'AbortError'));
    };
    if (callerSignal) {
        if (callerSignal.aborted) {
            clearTimeout(timer);
            controller.abort(callerSignal.reason ?? new DOMException('Aborted', 'AbortError'));
            return { signal: controller.signal, cleanup: () => { } };
        }
        callerSignal.addEventListener('abort', onCallerAbort, { once: true });
    }
    return {
        signal: controller.signal,
        cleanup: () => {
            clearTimeout(timer);
            callerSignal?.removeEventListener('abort', onCallerAbort);
        },
    };
}
export class TokenSvcClient {
    baseUrl;
    apiKey;
    adminKey;
    getHeaders;
    timeoutMs;
    maxRetries;
    retryBaseDelayMs;
    fetchImpl;
    health;
    orgs;
    apiKeys;
    catalog;
    usage;
    budget;
    meters;
    plans;
    entitlements;
    features;
    discounts;
    ai;
    fees;
    caps;
    billingTargets;
    credit;
    exports;
    constructor(options) {
        if (!options?.baseUrl || typeof options.baseUrl !== 'string') {
            throw new Error('TokenSvcClient requires a non-empty baseUrl');
        }
        this.baseUrl = options.baseUrl.replace(/\/+$/, '');
        this.apiKey = options.apiKey;
        this.adminKey = options.adminKey;
        this.getHeaders = options.getHeaders;
        this.timeoutMs = options.timeoutMs ?? 15_000;
        this.maxRetries = Math.max(0, options.maxRetries ?? 0);
        this.retryBaseDelayMs = Math.max(1, options.retryBaseDelayMs ?? 250);
        this.fetchImpl = options.fetch ?? globalThis.fetch;
        this.health = {
            healthz: (opts) => this.request('GET', '/healthz', { skipAuth: true, reqOpts: opts }),
            readyz: (opts) => this.request('GET', '/readyz', { skipAuth: true, reqOpts: opts }),
        };
        this.orgs = {
            list: (params, opts) => this.request('GET', '/v1/admin/organizations', {
                query: params
                    ? {
                        limit: params.limit !== undefined ? String(params.limit) : undefined,
                        cursor: params.cursor,
                    }
                    : undefined,
                reqOpts: opts,
            }),
            get: (id, opts) => this.request('GET', `/v1/admin/organizations/${encodeURIComponent(id)}`, { reqOpts: opts }),
            create: (dto, opts) => this.request('POST', '/v1/admin/organizations', { body: dto, reqOpts: opts }),
            update: (id, dto, opts) => this.request('PATCH', `/v1/admin/organizations/${encodeURIComponent(id)}`, { body: dto, reqOpts: opts }),
            reparent: (id, dto, opts) => this.request('POST', `/v1/admin/organizations/${encodeURIComponent(id)}/reparent`, { body: dto, reqOpts: opts }),
            getTree: (id, opts) => this.request('GET', `/v1/admin/organizations/${encodeURIComponent(id)}/tree`, { reqOpts: opts }),
            listDescendants: (id, opts) => this.request('GET', `/v1/admin/organizations/${encodeURIComponent(id)}/descendants`, { reqOpts: opts }),
            getEncryptionKeyStatus: (orgId, opts) => this.request('GET', `/v1/organizations/${encodeURIComponent(orgId)}/encryption-key`, { reqOpts: opts }),
            rotateEncryptionKey: (orgId, opts) => this.request('POST', `/v1/organizations/${encodeURIComponent(orgId)}/encryption-key/rotate`, { reqOpts: opts }),
            getWebhooks: (orgId, opts) => this.request('GET', `/v1/admin/organizations/${encodeURIComponent(orgId)}/webhooks`, { reqOpts: opts }),
            updateWebhooks: (orgId, dto, opts) => this.request('PUT', `/v1/admin/organizations/${encodeURIComponent(orgId)}/webhooks`, {
                body: dto,
                reqOpts: opts,
            }),
            listWebhookDeliveries: (orgId, params, opts) => this.request('GET', `/v1/admin/organizations/${encodeURIComponent(orgId)}/webhooks/deliveries`, {
                query: params
                    ? {
                        limit: params.limit !== undefined ? String(params.limit) : undefined,
                        cursor: params.cursor,
                        eventType: params.eventType,
                        status: params.status,
                    }
                    : undefined,
                reqOpts: opts,
            }),
            replayWebhookDelivery: (orgId, deliveryId, opts) => this.request('POST', `/v1/admin/organizations/${encodeURIComponent(orgId)}/webhooks/deliveries/${encodeURIComponent(deliveryId)}/replay`, { reqOpts: opts }),
            testWebhook: (orgId, dto, opts) => this.request('POST', `/v1/admin/organizations/${encodeURIComponent(orgId)}/webhooks/test`, { body: dto ?? {}, reqOpts: opts }),
            listUsage: (orgId, params, opts) => this.request('GET', `/v1/admin/organizations/${encodeURIComponent(orgId)}/usage`, {
                query: params
                    ? {
                        from: params.from,
                        to: params.to,
                        llm: params.llm,
                        model: params.model,
                        limit: params.limit !== undefined ? String(params.limit) : undefined,
                        cursor: params.cursor,
                    }
                    : undefined,
                reqOpts: opts,
            }),
        };
        this.apiKeys = {
            listOrgKeys: (orgId, opts) => this.request('GET', `/v1/admin/organizations/${encodeURIComponent(orgId)}/api-keys`, { reqOpts: opts }),
            createOrgKey: (orgId, dto, opts) => this.request('POST', `/v1/admin/organizations/${encodeURIComponent(orgId)}/api-keys`, { body: dto, reqOpts: opts }),
            revokeOrgKey: (orgId, keyId, opts) => this.request('DELETE', `/v1/admin/organizations/${encodeURIComponent(orgId)}/api-keys/${encodeURIComponent(keyId)}`, { reqOpts: opts }),
            listAdminKeys: (opts) => this.request('GET', '/v1/admin/api-keys', { reqOpts: opts }),
            createAdminKey: (dto, opts) => this.request('POST', '/v1/admin/api-keys', { body: dto, reqOpts: opts }),
            createScopedKey: (dto, opts) => this.request('POST', '/v1/admin/api-keys/scoped', { body: dto, reqOpts: opts }),
            revokeAdminKey: (keyId, opts) => this.request('DELETE', `/v1/admin/api-keys/${encodeURIComponent(keyId)}`, { reqOpts: opts }),
        };
        this.catalog = {
            listLlms: (opts) => this.request('GET', '/v1/catalog/llms', { reqOpts: opts }),
            listModels: (params, opts) => this.request('GET', '/v1/catalog/models', {
                query: params
                    ? {
                        llm: params.llm,
                        includeInactive: params.includeInactive !== undefined ? String(params.includeInactive) : undefined,
                    }
                    : undefined,
                reqOpts: opts,
            }),
            listCapabilities: (params, opts) => this.request('GET', '/v1/catalog/models/capabilities', {
                query: params
                    ? {
                        provider: params.provider,
                        modelSlug: params.modelSlug,
                    }
                    : undefined,
                reqOpts: opts,
            }),
            createLlm: (dto, opts) => this.request('POST', '/v1/admin/catalog/llms', { body: dto, reqOpts: opts }),
            createModel: (dto, opts) => this.request('POST', '/v1/admin/catalog/models', { body: dto, reqOpts: opts }),
            listModelPrices: (modelId, opts) => this.request('GET', `/v1/admin/catalog/models/${encodeURIComponent(modelId)}/prices`, { reqOpts: opts }),
            setModelPrice: (modelId, dto, opts) => this.request('POST', `/v1/admin/catalog/models/${encodeURIComponent(modelId)}/prices`, { body: dto, reqOpts: opts }),
        };
        this.usage = {
            record: (dto, opts) => this.request('POST', '/v1/usage', { body: dto, authKind: 'org', reqOpts: opts }),
            recordBatch: (dto, opts) => this.request('POST', '/v1/usage/batch', { body: dto, authKind: 'org', reqOpts: opts }),
            recordAdmin: (dto, opts) => this.request('POST', '/v1/admin/usage', { body: dto, reqOpts: opts }),
            recordAdminBatch: (dto, opts) => this.request('POST', '/v1/admin/usage/batch', { body: dto, reqOpts: opts }),
            getRollups: (orgId, params, opts) => this.request('GET', `/v1/admin/usage/${encodeURIComponent(orgId)}/rollups`, { query: { from: params.from, to: params.to }, reqOpts: opts }),
            getByMetadata: (orgId, params, opts) => this.request('GET', `/v1/admin/usage/${encodeURIComponent(orgId)}/by-metadata`, {
                query: {
                    key: params.key,
                    from: params.from,
                    to: params.to,
                    limit: params.limit !== undefined ? String(params.limit) : undefined,
                    distinctKey: params.distinctKey,
                    filterKey: params.filterKey,
                    filterValue: params.filterValue,
                    splitBy: params.splitBy,
                },
                reqOpts: opts,
            }),
            getBreakdown: (orgId, params, opts) => this.request('GET', `/v1/admin/usage/${encodeURIComponent(orgId)}/breakdown`, {
                query: {
                    from: params.from,
                    to: params.to,
                    by: params.by,
                    includeDescendants: params.includeDescendants !== undefined ? String(params.includeDescendants) : undefined,
                    groupBy: params.groupBy,
                },
                reqOpts: opts,
            }),
            getCrossOrgCostSummary: (params, opts) => this.request('GET', '/v1/admin/cost/cross-org-summary', {
                query: params
                    ? {
                        asOf: params.asOf,
                        limit: params.limit !== undefined ? String(params.limit) : undefined,
                        cursor: params.cursor,
                    }
                    : undefined,
                reqOpts: opts,
            }),
        };
        this.budget = {
            check: (orgId, opts) => this.request('POST', `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/check`, { reqOpts: opts }),
            getBalance: (orgId, opts) => this.request('GET', `/v1/organizations/${encodeURIComponent(orgId)}/credit/balance`, {
                authKind: 'org',
                reqOpts: opts,
            }),
            estimate: (orgId, dto, opts) => this.request('POST', `/v1/organizations/${encodeURIComponent(orgId)}/credit/estimate`, {
                body: dto,
                authKind: 'org',
                reqOpts: opts,
            }),
            getPolicy: (orgId, opts) => this.request('GET', `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/policy`, { reqOpts: opts }),
            updatePolicy: (orgId, dto, opts) => this.request('PATCH', `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/policy`, {
                body: dto,
                reqOpts: opts,
            }),
            setMetering: (orgId, dto, opts) => this.request('PUT', `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/metering`, { body: dto, reqOpts: opts }),
            listGrants: (orgId, params, opts) => this.request('GET', `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/grants`, {
                query: params
                    ? {
                        limit: params.limit !== undefined ? String(params.limit) : undefined,
                        cursor: params.cursor,
                    }
                    : undefined,
                reqOpts: opts,
            }),
            grant: (orgId, dto, opts) => this.request('POST', `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/grants`, {
                body: dto,
                reqOpts: opts,
            }),
            reserve: (orgId, dto, opts) => this.request('POST', `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/reserve`, { body: dto, reqOpts: opts }),
            release: (orgId, dto, opts) => this.request('POST', `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/release`, { body: dto, reqOpts: opts }),
            consume: (orgId, dto, opts) => this.request('POST', `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/consume`, { body: dto, reqOpts: opts }),
            extend: (orgId, dto, opts) => this.request('POST', `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/extend`, { body: dto, reqOpts: opts }),
            reserveOrg: (orgId, dto, opts) => this.request('POST', `/v1/organizations/${encodeURIComponent(orgId)}/credit/reserve`, { body: dto, authKind: 'org', reqOpts: opts }),
            releaseOrg: (orgId, dto, opts) => this.request('POST', `/v1/organizations/${encodeURIComponent(orgId)}/credit/release`, { body: dto, authKind: 'org', reqOpts: opts }),
            consumeOrg: (orgId, dto, opts) => this.request('POST', `/v1/organizations/${encodeURIComponent(orgId)}/credit/consume`, { body: dto, authKind: 'org', reqOpts: opts }),
            extendOrg: (orgId, dto, opts) => this.request('POST', `/v1/organizations/${encodeURIComponent(orgId)}/credit/extend`, { body: dto, authKind: 'org', reqOpts: opts }),
            acquireLease: (orgId, dto, opts) => this.request('POST', `/v1/organizations/${encodeURIComponent(orgId)}/credit/lease`, { body: dto, authKind: 'org', reqOpts: opts }),
            renewLease: (orgId, leaseId, dto, opts) => this.request('POST', `/v1/organizations/${encodeURIComponent(orgId)}/credit/lease/${encodeURIComponent(leaseId)}/renew`, { body: dto, authKind: 'org', reqOpts: opts }),
        };
        this.credit = {
            getPeg: (opts) => this.request('GET', '/v1/admin/credit/peg', { reqOpts: opts }),
            setPeg: (dto, opts) => this.request('POST', '/v1/admin/credit/peg', { body: dto, reqOpts: opts }),
            listRateCards: (params, opts) => this.request('GET', '/v1/admin/credit/rate-cards', {
                query: params
                    ? {
                        status: params.status,
                        llmSlug: params.llmSlug,
                        modelSlug: params.modelSlug,
                    }
                    : undefined,
                reqOpts: opts,
            }),
            getRateCard: (id, opts) => this.request('GET', `/v1/admin/credit/rate-cards/${encodeURIComponent(id)}`, { reqOpts: opts }),
            createRateCard: (dto, opts) => this.request('POST', '/v1/admin/credit/rate-cards', { body: dto, reqOpts: opts }),
            updateRateCard: (id, dto, opts) => this.request('PATCH', `/v1/admin/credit/rate-cards/${encodeURIComponent(id)}`, {
                body: dto,
                reqOpts: opts,
            }),
            deleteRateCard: (id, opts) => this.request('DELETE', `/v1/admin/credit/rate-cards/${encodeURIComponent(id)}`, { reqOpts: opts }),
            publishRateCard: (id, dto, opts) => this.request('POST', `/v1/admin/credit/rate-cards/${encodeURIComponent(id)}/publish`, {
                body: dto,
                reqOpts: opts,
            }),
            retireRateCard: (id, opts) => this.request('POST', `/v1/admin/credit/rate-cards/${encodeURIComponent(id)}/retire`, {
                reqOpts: opts,
            }),
            getRateCardMarginReadout: (id, opts) => this.request('GET', `/v1/admin/credit/rate-cards/${encodeURIComponent(id)}/margin-readout`, { reqOpts: opts }),
            listPublicRateCards: (opts) => this.request('GET', '/v1/credit/rate-cards', {
                authKind: 'org',
                reqOpts: opts,
            }),
            getReconciliation: (params, opts) => this.request('GET', '/v1/admin/credit/reconciliation', {
                query: {
                    orgId: params.orgId,
                    from: params.from,
                    to: params.to,
                    groupBy: params.groupBy,
                },
                reqOpts: opts,
            }),
        };
        this.exports = {
            list: (params, opts) => this.request('GET', '/v1/admin/billing-exports', {
                query: params
                    ? {
                        orgId: params.orgId,
                        status: params.status,
                        limit: params.limit !== undefined ? String(params.limit) : undefined,
                        cursor: params.cursor,
                    }
                    : undefined,
                reqOpts: opts,
            }),
            trigger: (orgId, dto, opts) => this.request('POST', `/v1/admin/organizations/${encodeURIComponent(orgId)}/billing-export/run`, { query: { period: dto.period }, reqOpts: opts }),
            createSignedDownloadUrl: (orgId, exportId, opts) => this.request('POST', `/v1/admin/organizations/${encodeURIComponent(orgId)}/exports/${encodeURIComponent(exportId)}/signed-url`, { reqOpts: opts }),
        };
        this.meters = {
            list: (opts) => this.request('GET', '/v1/admin/meters', { reqOpts: opts }),
            create: (dto, opts) => this.request('POST', '/v1/admin/meters', { body: dto, reqOpts: opts }),
            update: (id, dto, opts) => this.request('PATCH', `/v1/admin/meters/${encodeURIComponent(id)}`, { body: dto, reqOpts: opts }),
            listRateCards: (meterId, opts) => this.request('GET', `/v1/admin/meters/${encodeURIComponent(meterId)}/rate-cards`, { reqOpts: opts }),
            createRateCard: (meterId, dto, opts) => this.request('POST', `/v1/admin/meters/${encodeURIComponent(meterId)}/rate-cards`, { body: dto, reqOpts: opts }),
            publishRateCard: (id, opts) => this.request('POST', `/v1/admin/meters/rate-cards/${encodeURIComponent(id)}/publish`, { reqOpts: opts }),
            retireRateCard: (id, opts) => this.request('POST', `/v1/admin/meters/rate-cards/${encodeURIComponent(id)}/retire`, { reqOpts: opts }),
            simulateRateCard: (id, dto, opts) => this.request('POST', `/v1/admin/meters/rate-cards/${encodeURIComponent(id)}/simulate`, { body: dto, reqOpts: opts }),
            record: (dto, opts) => this.request('POST', '/v1/meter-events', { body: dto, authKind: 'org', reqOpts: opts }),
            recordBatch: (dto, opts) => this.request('POST', '/v1/meter-events/batch', {
                body: dto,
                authKind: 'org',
                reqOpts: opts,
            }),
            recordAdmin: (dto, opts) => this.request('POST', '/v1/admin/meter-events', { body: dto, reqOpts: opts }),
            recordAdminBatch: (dto, opts) => this.request('POST', '/v1/admin/meter-events/batch', { body: dto, reqOpts: opts }),
            listOrgEvents: (orgId, params, opts) => this.request('GET', `/v1/admin/organizations/${encodeURIComponent(orgId)}/meter-events`, {
                query: params
                    ? {
                        meterSlug: params.meterSlug,
                        from: params.from,
                        to: params.to,
                        limit: params.limit !== undefined ? String(params.limit) : undefined,
                        cursor: params.cursor,
                    }
                    : undefined,
                reqOpts: opts,
            }),
            voidEvent: (orgId, eventId, dto, opts) => this.request('POST', `/v1/admin/organizations/${encodeURIComponent(orgId)}/meter-events/${encodeURIComponent(eventId)}/void`, { body: dto, reqOpts: opts }),
            getOrgRatingSummary: (orgId, params, opts) => this.request('GET', `/v1/admin/organizations/${encodeURIComponent(orgId)}/rating-summary`, { query: { from: params.from, to: params.to }, reqOpts: opts }),
            orgMeterBreakdown: (orgId, params, opts) => this.request('GET', `/v1/admin/organizations/${encodeURIComponent(orgId)}/meter-usage/breakdown`, {
                query: {
                    meterSlug: params.meterSlug,
                    from: params.from,
                    to: params.to,
                    granularity: params.granularity,
                    groupBy: params.groupBy,
                    includeDescendants: params.includeDescendants !== undefined ? String(params.includeDescendants) : undefined,
                },
                reqOpts: opts,
            }),
            crossOrgRatingSummary: (params, opts) => this.request('GET', '/v1/admin/rating/cross-org-summary', {
                query: {
                    from: params.from,
                    to: params.to,
                    onlyActive: params.onlyActive !== undefined ? String(params.onlyActive) : undefined,
                },
                reqOpts: opts,
            }),
        };
        this.plans = {
            list: (opts) => this.request('GET', '/v1/admin/plans', { reqOpts: opts }),
            get: (id, opts) => this.request('GET', `/v1/admin/plans/${encodeURIComponent(id)}`, { reqOpts: opts }),
            create: (dto, opts) => this.request('POST', '/v1/admin/plans', { body: dto, reqOpts: opts }),
            update: (id, dto, opts) => this.request('PATCH', `/v1/admin/plans/${encodeURIComponent(id)}`, { body: dto, reqOpts: opts }),
            remove: (id, opts) => this.request('DELETE', `/v1/admin/plans/${encodeURIComponent(id)}`, { reqOpts: opts }),
            getForOrg: (orgId, opts) => this.request('GET', `/v1/admin/organizations/${encodeURIComponent(orgId)}/plan`, { reqOpts: opts }),
            assignToOrg: (orgId, dto, opts) => this.request('PUT', `/v1/admin/organizations/${encodeURIComponent(orgId)}/plan`, { body: dto, reqOpts: opts }),
            unassignFromOrg: (orgId, opts) => this.request('DELETE', `/v1/admin/organizations/${encodeURIComponent(orgId)}/plan`, { reqOpts: opts }),
            getOrgEntitlements: (orgId, opts) => this.request('GET', `/v1/admin/organizations/${encodeURIComponent(orgId)}/entitlements`, { reqOpts: opts }),
        };
        this.entitlements = {
            get: (opts) => this.request('GET', '/v1/entitlements', { authKind: 'org', reqOpts: opts }),
            hasFeature: async (key, opts) => {
                const snap = await this.entitlements.get(opts);
                return Boolean(snap.entitlements[key]);
            },
            meterUsageSummary: (params, opts) => this.request('GET', '/v1/meter-usage/summary', {
                query: { from: params.from, to: params.to },
                authKind: 'org',
                reqOpts: opts,
            }),
            meterUsageBreakdown: (params, opts) => this.request('GET', '/v1/meter-usage/breakdown', {
                query: {
                    meterSlug: params.meterSlug,
                    from: params.from,
                    to: params.to,
                    granularity: params.granularity,
                    groupBy: params.groupBy,
                },
                authKind: 'org',
                reqOpts: opts,
            }),
        };
        this.features = {
            list: (opts) => this.request('GET', '/v1/admin/features', {
                authKind: 'admin',
                reqOpts: opts,
            }),
            get: (id, opts) => this.request('GET', `/v1/admin/features/${encodeURIComponent(id)}`, {
                authKind: 'admin',
                reqOpts: opts,
            }),
            create: (dto, opts) => this.request('POST', '/v1/admin/features', {
                authKind: 'admin',
                body: dto,
                reqOpts: opts,
            }),
            update: (id, dto, opts) => this.request('PATCH', `/v1/admin/features/${encodeURIComponent(id)}`, {
                authKind: 'admin',
                body: dto,
                reqOpts: opts,
            }),
            delete: (id, opts) => this.request('DELETE', `/v1/admin/features/${encodeURIComponent(id)}`, {
                authKind: 'admin',
                reqOpts: opts,
            }),
        };
        this.discounts = {
            list: (params, opts) => this.request('GET', '/v1/admin/discounts', {
                authKind: 'admin',
                query: params?.isActive !== undefined ? { isActive: String(params.isActive) } : undefined,
                reqOpts: opts,
            }),
            get: (id, opts) => this.request('GET', `/v1/admin/discounts/${encodeURIComponent(id)}`, {
                authKind: 'admin',
                reqOpts: opts,
            }),
            create: (dto, opts) => this.request('POST', '/v1/admin/discounts', {
                authKind: 'admin',
                body: dto,
                reqOpts: opts,
            }),
            update: (id, dto, opts) => this.request('PATCH', `/v1/admin/discounts/${encodeURIComponent(id)}`, {
                authKind: 'admin',
                body: dto,
                reqOpts: opts,
            }),
            delete: (id, opts) => this.request('DELETE', `/v1/admin/discounts/${encodeURIComponent(id)}`, {
                authKind: 'admin',
                reqOpts: opts,
            }),
            listForOrg: (orgId, params, opts) => this.request('GET', `/v1/admin/organizations/${encodeURIComponent(orgId)}/discounts`, {
                authKind: 'admin',
                query: params?.status ? { status: params.status } : undefined,
                reqOpts: opts,
            }),
            listOrgOwn: (opts) => this.request('GET', '/v1/discounts', {
                authKind: 'org',
                reqOpts: opts,
            }),
            assignToOrg: (orgId, dto, opts) => this.request('POST', `/v1/admin/organizations/${encodeURIComponent(orgId)}/discounts`, {
                authKind: 'admin',
                body: dto,
                reqOpts: opts,
            }),
            updateForOrg: (orgId, discountId, dto, opts) => this.request('PATCH', `/v1/admin/organizations/${encodeURIComponent(orgId)}/discounts/${encodeURIComponent(discountId)}`, {
                authKind: 'admin',
                body: dto,
                reqOpts: opts,
            }),
            revokeForOrg: (orgId, discountId, dto, opts) => this.request('POST', `/v1/admin/organizations/${encodeURIComponent(orgId)}/discounts/${encodeURIComponent(discountId)}/revoke`, {
                authKind: 'admin',
                body: dto ?? {},
                reqOpts: opts,
            }),
            listApplications: (orgId, opts) => this.request('GET', `/v1/admin/organizations/${encodeURIComponent(orgId)}/discount-applications`, {
                authKind: 'admin',
                reqOpts: opts,
            }),
            previewForOrg: (orgId, dto, opts) => this.request('POST', `/v1/admin/organizations/${encodeURIComponent(orgId)}/discounts/preview`, {
                authKind: 'admin',
                body: dto,
                reqOpts: opts,
            }),
        };
        this.ai = {
            status: (opts) => this.request('GET', '/v1/ai/status', { reqOpts: opts }),
            getSettings: (opts) => this.request('GET', '/v1/admin/ai/settings', {
                authKind: 'admin',
                reqOpts: opts,
            }),
            updateSettings: (dto, opts) => this.request('PUT', '/v1/admin/ai/settings', {
                authKind: 'admin',
                body: dto,
                reqOpts: opts,
            }),
            getProposal: (id, opts) => this.request('GET', `/v1/admin/ai/proposals/${encodeURIComponent(id)}`, {
                authKind: 'admin',
                reqOpts: opts,
            }),
            confirmProposal: (id, opts) => this.request('POST', `/v1/admin/ai/proposals/${encodeURIComponent(id)}/confirm`, { authKind: 'admin', body: {}, reqOpts: opts }),
            cancelProposal: (id, opts) => this.request('DELETE', `/v1/admin/ai/proposals/${encodeURIComponent(id)}`, { authKind: 'admin', reqOpts: opts }),
        };
        this.fees = {
            list: (orgId, opts) => this.request('GET', `/v1/admin/organizations/${encodeURIComponent(orgId)}/fee-schedules`, { reqOpts: opts }),
            create: (orgId, dto, opts) => this.request('POST', `/v1/admin/organizations/${encodeURIComponent(orgId)}/fee-schedules`, { body: dto, reqOpts: opts }),
            update: (orgId, feeId, dto, opts) => this.request('PATCH', `/v1/admin/organizations/${encodeURIComponent(orgId)}/fee-schedules/${encodeURIComponent(feeId)}`, { body: dto, reqOpts: opts }),
            delete: (orgId, feeId, opts) => this.request('DELETE', `/v1/admin/organizations/${encodeURIComponent(orgId)}/fee-schedules/${encodeURIComponent(feeId)}`, { reqOpts: opts }),
        };
        this.caps = {
            list: (orgId, opts) => this.request('GET', `/v1/admin/organizations/${encodeURIComponent(orgId)}/meter-caps`, { reqOpts: opts }),
            create: (orgId, dto, opts) => this.request('POST', `/v1/admin/organizations/${encodeURIComponent(orgId)}/meter-caps`, { body: dto, reqOpts: opts }),
            update: (orgId, capId, dto, opts) => this.request('PATCH', `/v1/admin/organizations/${encodeURIComponent(orgId)}/meter-caps/${encodeURIComponent(capId)}`, { body: dto, reqOpts: opts }),
            delete: (orgId, capId, opts) => this.request('DELETE', `/v1/admin/organizations/${encodeURIComponent(orgId)}/meter-caps/${encodeURIComponent(capId)}`, { reqOpts: opts }),
            check: (orgId, meterSlug, dto, opts) => this.request('POST', `/v1/admin/organizations/${encodeURIComponent(orgId)}/meters/${encodeURIComponent(meterSlug)}/check`, { body: dto ?? {}, reqOpts: opts }),
            checkOrg: (meterSlug, dto, opts) => this.request('POST', `/v1/meters/${encodeURIComponent(meterSlug)}/check`, { body: dto ?? {}, authKind: 'org', reqOpts: opts }),
        };
        this.billingTargets = {
            list: (params, opts) => this.request('GET', '/v1/admin/billing-targets', {
                query: params ? { orgId: params.orgId } : undefined,
                reqOpts: opts,
            }),
            get: (id, opts) => this.request('GET', `/v1/admin/billing-targets/${encodeURIComponent(id)}`, { reqOpts: opts }),
            create: (dto, opts) => this.request('POST', '/v1/admin/billing-targets', { body: dto, reqOpts: opts }),
            update: (id, dto, opts) => this.request('PATCH', `/v1/admin/billing-targets/${encodeURIComponent(id)}`, {
                body: dto,
                reqOpts: opts,
            }),
            delete: (id, opts) => this.request('DELETE', `/v1/admin/billing-targets/${encodeURIComponent(id)}`, { reqOpts: opts }),
            preview: (id, dto, opts) => this.request('POST', `/v1/admin/billing-targets/${encodeURIComponent(id)}/preview`, { body: dto, reqOpts: opts }),
            submit: (id, dto, opts) => this.request('POST', `/v1/admin/billing-targets/${encodeURIComponent(id)}/submit`, {
                body: dto,
                reqOpts: opts,
            }),
            listSubmissions: (params, opts) => this.request('GET', '/v1/admin/billing-submissions', {
                query: params
                    ? {
                        targetId: params.targetId,
                        orgId: params.orgId,
                        status: params.status,
                        limit: params.limit !== undefined ? String(params.limit) : undefined,
                        cursor: params.cursor,
                    }
                    : undefined,
                reqOpts: opts,
            }),
            downloadSubmissionCsv: (submissionId, opts) => this.requestText('GET', `/v1/admin/billing-submissions/${encodeURIComponent(submissionId)}/csv`, {
                accept: 'text/csv',
                reqOpts: opts,
            }),
            replaySubmission: (submissionId, opts) => this.request('POST', `/v1/admin/billing-submissions/${encodeURIComponent(submissionId)}/replay`, { reqOpts: opts }),
        };
    }
    async buildHeaders(opts) {
        const headers = {};
        if (opts.accept)
            headers['Accept'] = opts.accept;
        if (opts.hasBody)
            headers['Content-Type'] = 'application/json';
        if (!opts.skipAuth) {
            if (opts.authKind === 'org' && this.apiKey?.startsWith('tok_live_')) {
                headers['Authorization'] = `Bearer ${this.apiKey}`;
            }
            else if (this.adminKey) {
                headers['X-Admin-Key'] = this.adminKey;
            }
            else if (this.apiKey) {
                if (this.apiKey.startsWith('tok_live_')) {
                    headers['Authorization'] = `Bearer ${this.apiKey}`;
                }
                else {
                    headers['X-Admin-Key'] = this.apiKey;
                }
            }
            if (this.getHeaders) {
                const dynamic = await this.getHeaders();
                Object.assign(headers, dynamic);
            }
        }
        if (opts.reqOpts?.idempotencyKey) {
            headers['Idempotency-Key'] = opts.reqOpts.idempotencyKey;
        }
        if (opts.reqOpts?.headers) {
            Object.assign(headers, opts.reqOpts.headers);
        }
        return headers;
    }
    buildUrl(path, query) {
        const url = new URL(`${this.baseUrl}${path}`);
        if (query) {
            for (const [k, v] of Object.entries(query)) {
                if (v !== undefined)
                    url.searchParams.set(k, v);
            }
        }
        return url.toString();
    }
    async requestText(method, path, opts = {}) {
        const hasBody = opts.body !== undefined;
        const headers = await this.buildHeaders({
            skipAuth: opts.skipAuth,
            authKind: opts.authKind,
            hasBody,
            accept: opts.accept ?? 'text/plain',
            reqOpts: opts.reqOpts,
        });
        const url = this.buildUrl(path, opts.query);
        const bodyStr = hasBody ? JSON.stringify(opts.body) : undefined;
        const timeoutMs = opts.reqOpts?.timeoutMs ?? this.timeoutMs;
        const canRetry = this.maxRetries > 0 && isRetrySafe(method, opts.body, opts.reqOpts);
        const maxAttempts = canRetry ? this.maxRetries + 1 : 1;
        for (let attempt = 0; attempt < maxAttempts; attempt++) {
            const { signal, cleanup } = combineSignals(opts.reqOpts?.signal, timeoutMs);
            try {
                const res = await this.fetchImpl(url, {
                    method,
                    headers,
                    body: bodyStr,
                    redirect: 'manual',
                    signal,
                });
                if (!res.ok) {
                    const isLast = attempt >= maxAttempts - 1;
                    if (!isLast && RETRYABLE_STATUSES.has(res.status)) {
                        if (res.status === 429) {
                            const errBody = await readResponseBody(res);
                            const errCode = typeof errBody === 'object' && errBody !== null && typeof errBody.code === 'string'
                                ? errBody.code
                                : undefined;
                            if (errCode && NON_RETRYABLE_429_CODES.has(errCode)) {
                                throw toApiError(res.status, errBody, `token-svc returned HTTP ${res.status}`);
                            }
                        }
                        else {
                            void res.body?.cancel().catch(() => undefined);
                        }
                        const retryAfter = parseRetryAfterMs(res.headers.get('retry-after'));
                        const fallbackDelay = Math.min(this.retryBaseDelayMs * 2 ** attempt * (0.5 + Math.random() * 0.5), MAX_RETRY_DELAY_MS);
                        cleanup();
                        await sleep(retryAfter ?? fallbackDelay, opts.reqOpts?.signal);
                        continue;
                    }
                    const errBody = await readResponseBody(res);
                    throw toApiError(res.status, errBody, `token-svc returned HTTP ${res.status}`);
                }
                if (res.status === 204)
                    return '';
                return await res.text();
            }
            catch (err) {
                if (err instanceof TokenSvcApiError) {
                    throw err;
                }
                const isLast = attempt >= maxAttempts - 1;
                const isNetworkError = err instanceof TypeError;
                if (!isLast && isNetworkError && !opts.reqOpts?.signal?.aborted) {
                    cleanup();
                    const delay = Math.min(this.retryBaseDelayMs * 2 ** attempt * (0.5 + Math.random() * 0.5), MAX_RETRY_DELAY_MS);
                    await sleep(delay, opts.reqOpts?.signal);
                    continue;
                }
                throw err;
            }
            finally {
                cleanup();
            }
        }
        throw new Error('token-svc request exhausted retry loop unexpectedly');
    }
    async request(method, path, opts = {}) {
        const text = await this.requestText(method, path, { ...opts, accept: 'application/json' });
        if (text === '') {
            return undefined;
        }
        return JSON.parse(text);
    }
}
async function readResponseBody(res) {
    const text = await res.text().catch(() => '');
    if (!text)
        return undefined;
    try {
        return JSON.parse(text);
    }
    catch {
        return { message: text };
    }
}
export function createTokenSvcClient(options) {
    return new TokenSvcClient(options);
}
