import { toApiError } from './errors.js';
export class TokenSvcClient {
    baseUrl;
    apiKey;
    adminKey;
    getHeaders;
    timeoutMs;
    fetchImpl;
    health;
    orgs;
    apiKeys;
    catalog;
    usage;
    budget;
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
        this.fetchImpl = options.fetch ?? globalThis.fetch;
        this.health = {
            healthz: () => this.request('GET', '/healthz', { skipAuth: true }),
            readyz: () => this.request('GET', '/readyz', { skipAuth: true }),
        };
        this.orgs = {
            list: (params) => this.request('GET', '/v1/admin/organizations', {
                query: params
                    ? {
                        limit: params.limit !== undefined ? String(params.limit) : undefined,
                        cursor: params.cursor,
                    }
                    : undefined,
            }),
            get: (id) => this.request('GET', `/v1/admin/organizations/${encodeURIComponent(id)}`),
            create: (dto) => this.request('POST', '/v1/admin/organizations', { body: dto }),
            update: (id, dto) => this.request('PATCH', `/v1/admin/organizations/${encodeURIComponent(id)}`, { body: dto }),
            getWebhooks: (orgId) => this.request('GET', `/v1/admin/organizations/${encodeURIComponent(orgId)}/webhooks`),
            updateWebhooks: (orgId, dto) => this.request('PUT', `/v1/admin/organizations/${encodeURIComponent(orgId)}/webhooks`, {
                body: dto,
            }),
            listUsage: (orgId, params) => this.request('GET', `/v1/admin/organizations/${encodeURIComponent(orgId)}/usage`, {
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
            }),
        };
        this.apiKeys = {
            listOrgKeys: (orgId) => this.request('GET', `/v1/admin/organizations/${encodeURIComponent(orgId)}/api-keys`),
            createOrgKey: (orgId, dto) => this.request('POST', `/v1/admin/organizations/${encodeURIComponent(orgId)}/api-keys`, { body: dto }),
            revokeOrgKey: (orgId, keyId) => this.request('DELETE', `/v1/admin/organizations/${encodeURIComponent(orgId)}/api-keys/${encodeURIComponent(keyId)}`),
            listAdminKeys: () => this.request('GET', '/v1/admin/api-keys'),
            createAdminKey: (dto) => this.request('POST', '/v1/admin/api-keys', { body: dto }),
            revokeAdminKey: (keyId) => this.request('DELETE', `/v1/admin/api-keys/${encodeURIComponent(keyId)}`),
        };
        this.catalog = {
            listLlms: () => this.request('GET', '/v1/catalog/llms'),
            listModels: (params) => this.request('GET', '/v1/catalog/models', {
                query: params
                    ? {
                        llm: params.llm,
                        includeInactive: params.includeInactive !== undefined ? String(params.includeInactive) : undefined,
                    }
                    : undefined,
            }),
            listCapabilities: (params) => this.request('GET', '/v1/catalog/models/capabilities', {
                query: params
                    ? {
                        provider: params.provider,
                        modelSlug: params.modelSlug,
                    }
                    : undefined,
            }),
            createLlm: (dto) => this.request('POST', '/v1/admin/catalog/llms', { body: dto }),
            createModel: (dto) => this.request('POST', '/v1/admin/catalog/models', { body: dto }),
            listModelPrices: (modelId) => this.request('GET', `/v1/admin/catalog/models/${encodeURIComponent(modelId)}/prices`),
            setModelPrice: (modelId, dto) => this.request('POST', `/v1/admin/catalog/models/${encodeURIComponent(modelId)}/prices`, { body: dto }),
        };
        this.usage = {
            record: (dto) => this.request('POST', '/v1/usage', { body: dto, authKind: 'org' }),
            recordAdmin: (dto) => this.request('POST', '/v1/admin/usage', { body: dto }),
            getRollups: (orgId, params) => this.request('GET', `/v1/admin/usage/${encodeURIComponent(orgId)}/rollups`, { query: { from: params.from, to: params.to } }),
            getBreakdown: (orgId, params) => this.request('GET', `/v1/admin/usage/${encodeURIComponent(orgId)}/breakdown`, { query: { from: params.from, to: params.to, by: params.by } }),
            getCrossOrgCostSummary: (params) => this.request('GET', '/v1/admin/cost/cross-org-summary', {
                query: params
                    ? {
                        asOf: params.asOf,
                        limit: params.limit !== undefined ? String(params.limit) : undefined,
                        cursor: params.cursor,
                    }
                    : undefined,
            }),
        };
        this.budget = {
            check: (orgId) => this.request('POST', `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/check`),
            getBalance: (orgId) => this.request('GET', `/v1/organizations/${encodeURIComponent(orgId)}/credit/balance`),
            estimate: (orgId, dto) => this.request('POST', `/v1/organizations/${encodeURIComponent(orgId)}/credit/estimate`, {
                body: dto,
            }),
            getPolicy: (orgId) => this.request('GET', `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/policy`),
            updatePolicy: (orgId, dto) => this.request('PATCH', `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/policy`, {
                body: dto,
            }),
            grant: (orgId, dto) => this.request('POST', `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/grants`, {
                body: dto,
            }),
            reserve: (orgId, dto) => this.request('POST', `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/reserve`, { body: dto }),
            release: (orgId, dto) => this.request('POST', `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/release`, { body: dto }),
            consume: (orgId, dto) => this.request('POST', `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/consume`, { body: dto }),
            extend: (orgId, dto) => this.request('POST', `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/extend`, { body: dto }),
        };
        this.exports = {
            list: (params) => this.request('GET', '/v1/admin/billing-exports', {
                query: params
                    ? {
                        orgId: params.orgId,
                        status: params.status,
                        limit: params.limit !== undefined ? String(params.limit) : undefined,
                        cursor: params.cursor,
                    }
                    : undefined,
            }),
            trigger: (orgId, dto) => this.request('POST', `/v1/admin/organizations/${encodeURIComponent(orgId)}/billing-export/run`, { body: dto }),
            createSignedDownloadUrl: (orgId, exportId) => this.request('POST', `/v1/admin/organizations/${encodeURIComponent(orgId)}/exports/${encodeURIComponent(exportId)}/signed-url`),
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
    async request(method, path, opts = {}) {
        const hasBody = opts.body !== undefined;
        const headers = await this.buildHeaders({
            skipAuth: opts.skipAuth,
            authKind: opts.authKind,
            hasBody,
            accept: 'application/json',
        });
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), this.timeoutMs);
        let res;
        try {
            res = await this.fetchImpl(this.buildUrl(path, opts.query), {
                method,
                headers,
                body: hasBody ? JSON.stringify(opts.body) : undefined,
                signal: controller.signal,
            });
        }
        finally {
            clearTimeout(timer);
        }
        if (!res.ok) {
            const errBody = await readResponseBody(res);
            throw toApiError(res.status, errBody, `token-svc returned HTTP ${res.status}`);
        }
        if (res.status === 204) {
            return undefined;
        }
        const text = await res.text();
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
