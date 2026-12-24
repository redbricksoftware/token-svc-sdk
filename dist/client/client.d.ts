import type { ApiKeyRowDTO, BillingExportRunRowDTO, ConsumeCreditResponseDTO, CreateAdminApiKeyDTO, CreateCreditGrantDTO, CreateLlmDTO, CreateModelDTO, CreateOrgApiKeyDTO, CreateOrgDTO, CreditEstimateDTO, CreditEstimateRequestDTO, CreditGrantRowDTO, CreditPolicyDTO, CreditVerdictDTO, CrossOrgCostSummaryDTO, CrossOrgCostSummaryParams, CursorPageParams, DailyUsageRollupResponseDTO, ExtendCreditResponseDTO, HealthStatusDTO, ListBillingExportsParams, ListModelCapabilitiesParams, ListPublicModelsParams, ListUsageParams, LlmRowDTO, ModelCapabilityDTO, ModelPriceHistoryDTO, ModelPriceRowDTO, OrgApiKeyIssuedDTO, OrgRowDTO, OrgWebhooksDTO, PageResultDTO, PostAdminUsageDTO, PostUsageDTO, PublicLlmDTO, PublicModelDTO, ReleaseCreditRequestDTO, ReleaseCreditResponseDTO, ReserveCreditRequestDTO, ReserveCreditResponseDTO, SetModelPriceDTO, SignedDownloadUrlDTO, TriggerBillingExportDTO, UpdateCreditPolicyDTO, UpdateOrgDTO, UpdateOrgWebhooksDTO, UsageBreakdownParams, UsageBreakdownResponseDTO, UsageEventResponseDTO, UsageEventRowDTO, UsageRollupsParams } from '../types/dtos.js';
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
export declare class TokenSvcClient {
    private readonly baseUrl;
    private readonly apiKey?;
    private readonly adminKey?;
    private readonly getHeaders?;
    private readonly timeoutMs;
    private readonly fetchImpl;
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
    constructor(options: TokenSvcClientOptions);
    private buildHeaders;
    private buildUrl;
    private request;
}
export declare function createTokenSvcClient(options: TokenSvcClientOptions): TokenSvcClient;
