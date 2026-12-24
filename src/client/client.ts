import type {
  ApiKeyRowDTO,
  BillingExportRunRowDTO,
  ConsumeCreditResponseDTO,
  CreateAdminApiKeyDTO,
  CreateCreditGrantDTO,
  CreateLlmDTO,
  CreateModelDTO,
  CreateOrgApiKeyDTO,
  CreateOrgDTO,
  CreditEstimateDTO,
  CreditEstimateRequestDTO,
  CreditGrantRowDTO,
  CreditPolicyDTO,
  CreditVerdictDTO,
  CrossOrgCostSummaryDTO,
  CrossOrgCostSummaryParams,
  CursorPageParams,
  DailyUsageRollupResponseDTO,
  ExtendCreditResponseDTO,
  HealthStatusDTO,
  ListBillingExportsParams,
  ListModelCapabilitiesParams,
  ListPublicModelsParams,
  ListUsageParams,
  LlmRowDTO,
  ModelCapabilityDTO,
  ModelPriceHistoryDTO,
  ModelPriceRowDTO,
  OrgApiKeyIssuedDTO,
  OrgRowDTO,
  OrgWebhooksDTO,
  PageResultDTO,
  PostAdminUsageDTO,
  PostUsageDTO,
  PublicLlmDTO,
  PublicModelDTO,
  ReleaseCreditRequestDTO,
  ReleaseCreditResponseDTO,
  ReserveCreditRequestDTO,
  ReserveCreditResponseDTO,
  SetModelPriceDTO,
  SignedDownloadUrlDTO,
  TriggerBillingExportDTO,
  UpdateCreditPolicyDTO,
  UpdateOrgDTO,
  UpdateOrgWebhooksDTO,
  UsageBreakdownParams,
  UsageBreakdownResponseDTO,
  UsageEventResponseDTO,
  UsageEventRowDTO,
  UsageRollupsParams,
} from '../types/dtos.js';
import { toApiError } from './errors.js';

export interface TokenSvcClientOptions {
  /** Base URL of token-svc (server-side) or your authenticated proxy. */
  baseUrl: string;
  /**
   * API key for authentication. If it starts with `tok_live_`, it is sent as
   * `Authorization: Bearer <apiKey>`; otherwise it is sent as `X-Admin-Key: <apiKey>`.
   */
  apiKey?: string;
  /** Explicit admin key sent as `X-Admin-Key: <adminKey>` (overrides `apiKey` for admin headers). */
  adminKey?: string;
  /** Optional dynamic header resolver for proxy/session auth. */
  getHeaders?: () => Record<string, string> | Promise<Record<string, string>>;
  /** Per-request timeout in ms (default 15_000). */
  timeoutMs?: number;
  /** Optional fetch implementation override (useful for tests/custom agents). */
  fetch?: typeof globalThis.fetch;
}

export class TokenSvcClient {
  private readonly baseUrl: string;
  private readonly apiKey?: string;
  private readonly adminKey?: string;
  private readonly getHeaders?: TokenSvcClientOptions['getHeaders'];
  private readonly timeoutMs: number;
  private readonly fetchImpl: typeof globalThis.fetch;

  readonly health: {
    healthz: () => Promise<HealthStatusDTO>;
    readyz: () => Promise<HealthStatusDTO>;
  };

  readonly orgs: {
    list: (params?: CursorPageParams) => Promise<PageResultDTO<OrgRowDTO>>;
    get: (id: string) => Promise<OrgRowDTO>;
    create: (dto: CreateOrgDTO) => Promise<OrgRowDTO>;
    update: (id: string, dto: UpdateOrgDTO) => Promise<OrgRowDTO>;
    getWebhooks: (orgId: string) => Promise<OrgWebhooksDTO>;
    updateWebhooks: (orgId: string, dto: UpdateOrgWebhooksDTO) => Promise<OrgWebhooksDTO>;
    listUsage: (orgId: string, params?: ListUsageParams) => Promise<PageResultDTO<UsageEventRowDTO>>;
  };

  readonly apiKeys: {
    listOrgKeys: (orgId: string) => Promise<PageResultDTO<ApiKeyRowDTO>>;
    createOrgKey: (orgId: string, dto: CreateOrgApiKeyDTO) => Promise<OrgApiKeyIssuedDTO>;
    revokeOrgKey: (orgId: string, keyId: string) => Promise<void>;
    listAdminKeys: () => Promise<PageResultDTO<ApiKeyRowDTO>>;
    createAdminKey: (dto: CreateAdminApiKeyDTO) => Promise<OrgApiKeyIssuedDTO>;
    revokeAdminKey: (keyId: string) => Promise<void>;
  };

  readonly catalog: {
    listLlms: () => Promise<PageResultDTO<PublicLlmDTO>>;
    listModels: (params?: ListPublicModelsParams) => Promise<PageResultDTO<PublicModelDTO>>;
    listCapabilities: (params?: ListModelCapabilitiesParams) => Promise<ModelCapabilityDTO[]>;
    createLlm: (dto: CreateLlmDTO) => Promise<LlmRowDTO>;
    createModel: (dto: CreateModelDTO) => Promise<PublicModelDTO>;
    listModelPrices: (modelId: string) => Promise<ModelPriceHistoryDTO>;
    setModelPrice: (modelId: string, dto: SetModelPriceDTO) => Promise<ModelPriceRowDTO>;
  };

  readonly usage: {
    record: (dto: PostUsageDTO) => Promise<UsageEventResponseDTO>;
    recordAdmin: (dto: PostAdminUsageDTO) => Promise<UsageEventResponseDTO>;
    getRollups: (orgId: string, params: UsageRollupsParams) => Promise<DailyUsageRollupResponseDTO>;
    getBreakdown: (orgId: string, params: UsageBreakdownParams) => Promise<UsageBreakdownResponseDTO>;
    getCrossOrgCostSummary: (params?: CrossOrgCostSummaryParams) => Promise<CrossOrgCostSummaryDTO>;
  };

  readonly budget: {
    check: (orgId: string) => Promise<CreditVerdictDTO>;
    getBalance: (orgId: string) => Promise<CreditVerdictDTO>;
    estimate: (orgId: string, dto: CreditEstimateRequestDTO) => Promise<CreditEstimateDTO>;
    getPolicy: (orgId: string) => Promise<CreditPolicyDTO>;
    updatePolicy: (orgId: string, dto: UpdateCreditPolicyDTO) => Promise<CreditPolicyDTO>;
    grant: (orgId: string, dto: CreateCreditGrantDTO) => Promise<CreditGrantRowDTO>;
    reserve: (orgId: string, dto: ReserveCreditRequestDTO) => Promise<ReserveCreditResponseDTO>;
    release: (orgId: string, dto: ReleaseCreditRequestDTO) => Promise<ReleaseCreditResponseDTO>;
    consume: (orgId: string, dto: ReleaseCreditRequestDTO) => Promise<ConsumeCreditResponseDTO>;
    extend: (orgId: string, dto: ReleaseCreditRequestDTO) => Promise<ExtendCreditResponseDTO>;
  };

  readonly exports: {
    list: (params?: ListBillingExportsParams) => Promise<PageResultDTO<BillingExportRunRowDTO>>;
    trigger: (orgId: string, dto: TriggerBillingExportDTO) => Promise<BillingExportRunRowDTO>;
    createSignedDownloadUrl: (orgId: string, exportId: string) => Promise<SignedDownloadUrlDTO>;
  };

  constructor(options: TokenSvcClientOptions) {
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
      healthz: () => this.request<HealthStatusDTO>('GET', '/healthz', { skipAuth: true }),
      readyz: () => this.request<HealthStatusDTO>('GET', '/readyz', { skipAuth: true }),
    };

    this.orgs = {
      list: (params) =>
        this.request<PageResultDTO<OrgRowDTO>>('GET', '/v1/admin/organizations', {
          query: params
            ? {
                limit: params.limit !== undefined ? String(params.limit) : undefined,
                cursor: params.cursor,
              }
            : undefined,
        }),
      get: (id) => this.request<OrgRowDTO>('GET', `/v1/admin/organizations/${encodeURIComponent(id)}`),
      create: (dto) => this.request<OrgRowDTO>('POST', '/v1/admin/organizations', { body: dto }),
      update: (id, dto) =>
        this.request<OrgRowDTO>('PATCH', `/v1/admin/organizations/${encodeURIComponent(id)}`, { body: dto }),
      getWebhooks: (orgId) =>
        this.request<OrgWebhooksDTO>('GET', `/v1/admin/organizations/${encodeURIComponent(orgId)}/webhooks`),
      updateWebhooks: (orgId, dto) =>
        this.request<OrgWebhooksDTO>('PUT', `/v1/admin/organizations/${encodeURIComponent(orgId)}/webhooks`, {
          body: dto,
        }),
      listUsage: (orgId, params) =>
        this.request<PageResultDTO<UsageEventRowDTO>>(
          'GET',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/usage`,
          {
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
          },
        ),
    };

    this.apiKeys = {
      listOrgKeys: (orgId) =>
        this.request<PageResultDTO<ApiKeyRowDTO>>(
          'GET',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/api-keys`,
        ),
      createOrgKey: (orgId, dto) =>
        this.request<OrgApiKeyIssuedDTO>(
          'POST',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/api-keys`,
          { body: dto },
        ),
      revokeOrgKey: (orgId, keyId) =>
        this.request<void>(
          'DELETE',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/api-keys/${encodeURIComponent(keyId)}`,
        ),
      listAdminKeys: () => this.request<PageResultDTO<ApiKeyRowDTO>>('GET', '/v1/admin/api-keys'),
      createAdminKey: (dto) => this.request<OrgApiKeyIssuedDTO>('POST', '/v1/admin/api-keys', { body: dto }),
      revokeAdminKey: (keyId) =>
        this.request<void>('DELETE', `/v1/admin/api-keys/${encodeURIComponent(keyId)}`),
    };

    this.catalog = {
      listLlms: () => this.request<PageResultDTO<PublicLlmDTO>>('GET', '/v1/catalog/llms'),
      listModels: (params) =>
        this.request<PageResultDTO<PublicModelDTO>>('GET', '/v1/catalog/models', {
          query: params
            ? {
                llm: params.llm,
                includeInactive: params.includeInactive !== undefined ? String(params.includeInactive) : undefined,
              }
            : undefined,
        }),
      listCapabilities: (params) =>
        this.request<ModelCapabilityDTO[]>('GET', '/v1/catalog/models/capabilities', {
          query: params
            ? {
                provider: params.provider,
                modelSlug: params.modelSlug,
              }
            : undefined,
        }),
      createLlm: (dto) => this.request<LlmRowDTO>('POST', '/v1/admin/catalog/llms', { body: dto }),
      createModel: (dto) => this.request<PublicModelDTO>('POST', '/v1/admin/catalog/models', { body: dto }),
      listModelPrices: (modelId) =>
        this.request<ModelPriceHistoryDTO>(
          'GET',
          `/v1/admin/catalog/models/${encodeURIComponent(modelId)}/prices`,
        ),
      setModelPrice: (modelId, dto) =>
        this.request<ModelPriceRowDTO>(
          'POST',
          `/v1/admin/catalog/models/${encodeURIComponent(modelId)}/prices`,
          { body: dto },
        ),
    };

    this.usage = {
      record: (dto) => this.request<UsageEventResponseDTO>('POST', '/v1/usage', { body: dto, authKind: 'org' }),
      recordAdmin: (dto) => this.request<UsageEventResponseDTO>('POST', '/v1/admin/usage', { body: dto }),
      getRollups: (orgId, params) =>
        this.request<DailyUsageRollupResponseDTO>(
          'GET',
          `/v1/admin/usage/${encodeURIComponent(orgId)}/rollups`,
          { query: { from: params.from, to: params.to } },
        ),
      getBreakdown: (orgId, params) =>
        this.request<UsageBreakdownResponseDTO>(
          'GET',
          `/v1/admin/usage/${encodeURIComponent(orgId)}/breakdown`,
          { query: { from: params.from, to: params.to, by: params.by } },
        ),
      getCrossOrgCostSummary: (params) =>
        this.request<CrossOrgCostSummaryDTO>('GET', '/v1/admin/cost/cross-org-summary', {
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
      check: (orgId) =>
        this.request<CreditVerdictDTO>('POST', `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/check`),
      getBalance: (orgId) =>
        this.request<CreditVerdictDTO>('GET', `/v1/organizations/${encodeURIComponent(orgId)}/credit/balance`),
      estimate: (orgId, dto) =>
        this.request<CreditEstimateDTO>('POST', `/v1/organizations/${encodeURIComponent(orgId)}/credit/estimate`, {
          body: dto,
        }),
      getPolicy: (orgId) =>
        this.request<CreditPolicyDTO>('GET', `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/policy`),
      updatePolicy: (orgId, dto) =>
        this.request<CreditPolicyDTO>('PATCH', `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/policy`, {
          body: dto,
        }),
      grant: (orgId, dto) =>
        this.request<CreditGrantRowDTO>('POST', `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/grants`, {
          body: dto,
        }),
      reserve: (orgId, dto) =>
        this.request<ReserveCreditResponseDTO>(
          'POST',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/reserve`,
          { body: dto },
        ),
      release: (orgId, dto) =>
        this.request<ReleaseCreditResponseDTO>(
          'POST',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/release`,
          { body: dto },
        ),
      consume: (orgId, dto) =>
        this.request<ConsumeCreditResponseDTO>(
          'POST',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/consume`,
          { body: dto },
        ),
      extend: (orgId, dto) =>
        this.request<ExtendCreditResponseDTO>(
          'POST',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/extend`,
          { body: dto },
        ),
    };

    this.exports = {
      list: (params) =>
        this.request<PageResultDTO<BillingExportRunRowDTO>>('GET', '/v1/admin/billing-exports', {
          query: params
            ? {
                orgId: params.orgId,
                status: params.status,
                limit: params.limit !== undefined ? String(params.limit) : undefined,
                cursor: params.cursor,
              }
            : undefined,
        }),
      trigger: (orgId, dto) =>
        this.request<BillingExportRunRowDTO>(
          'POST',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/billing-export/run`,
          { body: dto },
        ),
      createSignedDownloadUrl: (orgId, exportId) =>
        this.request<SignedDownloadUrlDTO>(
          'POST',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/exports/${encodeURIComponent(exportId)}/signed-url`,
        ),
    };
  }

  private async buildHeaders(opts: {
    skipAuth?: boolean;
    authKind?: 'org' | 'admin';
    hasBody?: boolean;
    accept?: string;
  }): Promise<Record<string, string>> {
    const headers: Record<string, string> = {};
    if (opts.accept) headers['Accept'] = opts.accept;
    if (opts.hasBody) headers['Content-Type'] = 'application/json';
    if (!opts.skipAuth) {
      if (opts.authKind === 'org' && this.apiKey?.startsWith('tok_live_')) {
        headers['Authorization'] = `Bearer ${this.apiKey}`;
      } else if (this.adminKey) {
        headers['X-Admin-Key'] = this.adminKey;
      } else if (this.apiKey) {
        if (this.apiKey.startsWith('tok_live_')) {
          headers['Authorization'] = `Bearer ${this.apiKey}`;
        } else {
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

  private buildUrl(path: string, query?: Record<string, string | undefined>): string {
    const url = new URL(`${this.baseUrl}${path}`);
    if (query) {
      for (const [k, v] of Object.entries(query)) {
        if (v !== undefined) url.searchParams.set(k, v);
      }
    }
    return url.toString();
  }

  private async request<T>(
    method: string,
    path: string,
    opts: { query?: Record<string, string | undefined>; body?: unknown; skipAuth?: boolean; authKind?: 'org' | 'admin' } = {},
  ): Promise<T> {
    const hasBody = opts.body !== undefined;
    const headers = await this.buildHeaders({
      skipAuth: opts.skipAuth,
      authKind: opts.authKind,
      hasBody,
      accept: 'application/json',
    });
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    let res: Response;
    try {
      res = await this.fetchImpl(this.buildUrl(path, opts.query), {
        method,
        headers,
        body: hasBody ? JSON.stringify(opts.body) : undefined,
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timer);
    }

    if (!res.ok) {
      const errBody = await readResponseBody(res);
      throw toApiError(res.status, errBody, `token-svc returned HTTP ${res.status}`);
    }

    if (res.status === 204) {
      return undefined as T;
    }

    const text = await res.text();
    if (text === '') {
      return undefined as T;
    }
    return JSON.parse(text) as T;
  }
}

async function readResponseBody(res: Response): Promise<unknown> {
  const text = await res.text().catch(() => '');
  if (!text) return undefined;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return { message: text };
  }
}

export function createTokenSvcClient(options: TokenSvcClientOptions): TokenSvcClient {
  return new TokenSvcClient(options);
}
