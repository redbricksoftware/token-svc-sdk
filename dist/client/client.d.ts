import type { AiProposalConfirmResultDTO, AiProposalDTO, AiSettingsDTO, AiStatusDTO, UpdateAiSettingsDTO } from '../types/ai.js';
import type { OrgDiscountStatusENUM } from '../types/enums.js';
import type { ApiKeyRowDTO, AssignOrgPlanDTO, BatchMeterEventResponseDTO, BatchUsageResponseDTO, BillingExportRunRowDTO, BillingSubmissionDTO, BillingTargetDTO, ConsumeCreditRequestDTO, ConsumeCreditResponseDTO, CreateAdminApiKeyDTO, CreateBillingTargetDTO, CreateCreditGrantDTO, CreateCreditRateCardDTO, CreateDiscountTemplateDTO, CreateFeatureDefinitionDTO, CreateLlmDTO, CreateMeterDTO, CreateMeterRateCardDTO, CreateModelDTO, CreateOrgApiKeyDTO, CreateOrgDiscountDTO, CreateOrgDTO, CreateOrgFeeScheduleDTO, CreateOrgMeterCapDTO, CreatePlanDTO, CreateScopedApiKeyDTO, CreditEstimateDTO, CreditEstimateRequestDTO, CreditGrantRowDTO, CreditMeteringResponseDTO, CreditPegDTO, CreditPolicyDTO, CreditRateCardDTO, CreditRateCardMarginReadoutDTO, CreditReconciliationParams, CreditReconciliationResponseDTO, CreditVerdictDTO, CrossOrgCostSummaryDTO, CrossOrgCostSummaryParams, CrossOrgRatingSummaryDTO, CrossOrgRatingSummaryParams, CursorPageParams, DailyUsageRollupResponseDTO, DiscountTemplateDTO, ExtendCreditRequestDTO, ExtendCreditResponseDTO, FeatureDefinitionDTO, HealthStatusDTO, LeaseCreditRequestDTO, LeaseCreditResponseDTO, ListBillingExportsParams, ListBillingSubmissionsParams, ListCreditGrantsParams, ListCreditRateCardsParams, ListMeterEventsParams, ListModelCapabilitiesParams, ListWebhookDeliveriesParams, ListPublicModelsParams, ListUsageParams, LlmRowDTO, MeterCapCheckRequestDTO, MeterCapCheckResponseDTO, MeterDTO, MeterEventResponseDTO, MeterEventRowDTO, MeterRateCardDTO, MeterUsageBreakdownParams, MeterUsageBreakdownResponseDTO, ModelCapabilityDTO, ModelPriceHistoryDTO, ModelPriceRowDTO, OrgApiKeyIssuedDTO, OrgDescendantRowDTO, OrgDiscountApplicationDTO, OrgDiscountDTO, OrgEncryptionKeyStatusDTO, OrgEntitlementsSnapshotDTO, OrgFeeScheduleDTO, OrgMeterCapDTO, OrgPeriodRatingSummaryDTO, OrgPlanAssignmentDTO, OrgRowDTO, OrgTreeNodeDTO, OrgWebhooksDTO, PageResultDTO, PlanDTO, PostAdminMeterEventBatchDTO, PostAdminMeterEventDTO, PostAdminUsageBatchDTO, PostAdminUsageDTO, PostMeterEventBatchDTO, PostMeterEventDTO, PostUsageBatchDTO, PostUsageDTO, PreviewBillingTargetDTO, PreviewBillingTargetResponseDTO, PreviewOrgDiscountsRequestDTO, PublicLlmDTO, PublicModelDTO, PublishCreditRateCardDTO, ReleaseCreditRequestDTO, ReleaseCreditResponseDTO, RenewCreditLeaseRequestDTO, RenewCreditLeaseResponseDTO, ReparentOrgDTO, ReserveCreditRequestDTO, ReserveCreditResponseDTO, RevokeOrgDiscountDTO, SetCreditMeteringDTO, SetCreditPegDTO, SetModelPriceDTO, SignedDownloadUrlDTO, SimulateMeterRateRequestDTO, SimulateMeterRateResponseDTO, TestWebhookRequestDTO, TestWebhookResponseDTO, TriggerBillingExportDTO, TriggerBillingSubmissionDTO, UpdateBillingTargetDTO, UpdateCreditPolicyDTO, UpdateCreditRateCardDTO, UpdateDiscountTemplateDTO, UpdateFeatureDefinitionDTO, UpdateMeterDTO, UpdateOrgDiscountDTO, UpdateOrgDTO, UpdateOrgFeeScheduleDTO, UpdateOrgMeterCapDTO, UpdateOrgWebhooksDTO, UpdatePlanDTO, UsageBreakdownParams, UsageByMetadataParams, UsageByMetadataResponseDTO, UsageBreakdownResponseDTO, UsageEventResponseDTO, UsageEventRowDTO, UsageRollupsParams, VoidMeterEventDTO, WebhookDeliveryRowDTO } from '../types/dtos.js';
export interface TokenSvcRequestOptions {
    /** Optional caller abort signal combined with the request timeout. */
    signal?: AbortSignal;
    /** Per-request timeout override in ms. */
    timeoutMs?: number;
    /** Optional Idempotency-Key header value; also marks non-GET calls safe to retry. */
    idempotencyKey?: string;
    /** Extra headers merged on top of client/auth headers for this call. */
    headers?: Record<string, string>;
}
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
    /** Opt-in retry attempts for transient failures on safe/idempotent requests (default 0). */
    maxRetries?: number;
    /** Base delay in ms for exponential backoff with jitter when retrying (default 250). */
    retryBaseDelayMs?: number;
    /** Optional fetch implementation override (useful for tests/custom agents). */
    fetch?: typeof globalThis.fetch;
}
export declare const NON_RETRYABLE_429_CODES: ReadonlySet<string>;
export declare class TokenSvcClient {
    private readonly baseUrl;
    private readonly apiKey?;
    private readonly adminKey?;
    private readonly getHeaders?;
    private readonly timeoutMs;
    private readonly maxRetries;
    private readonly retryBaseDelayMs;
    private readonly fetchImpl;
    readonly health: {
        healthz: (opts?: TokenSvcRequestOptions) => Promise<HealthStatusDTO>;
        readyz: (opts?: TokenSvcRequestOptions) => Promise<HealthStatusDTO>;
    };
    readonly orgs: {
        list: (params?: CursorPageParams, opts?: TokenSvcRequestOptions) => Promise<PageResultDTO<OrgRowDTO>>;
        get: (id: string, opts?: TokenSvcRequestOptions) => Promise<OrgRowDTO>;
        create: (dto: CreateOrgDTO, opts?: TokenSvcRequestOptions) => Promise<OrgRowDTO>;
        update: (id: string, dto: UpdateOrgDTO, opts?: TokenSvcRequestOptions) => Promise<OrgRowDTO>;
        reparent: (id: string, dto: ReparentOrgDTO, opts?: TokenSvcRequestOptions) => Promise<OrgRowDTO>;
        getTree: (id: string, opts?: TokenSvcRequestOptions) => Promise<OrgTreeNodeDTO>;
        listDescendants: (id: string, opts?: TokenSvcRequestOptions) => Promise<PageResultDTO<OrgDescendantRowDTO>>;
        getEncryptionKeyStatus: (orgId: string, opts?: TokenSvcRequestOptions) => Promise<OrgEncryptionKeyStatusDTO>;
        rotateEncryptionKey: (orgId: string, opts?: TokenSvcRequestOptions) => Promise<OrgEncryptionKeyStatusDTO>;
        getWebhooks: (orgId: string, opts?: TokenSvcRequestOptions) => Promise<OrgWebhooksDTO>;
        updateWebhooks: (orgId: string, dto: UpdateOrgWebhooksDTO, opts?: TokenSvcRequestOptions) => Promise<OrgWebhooksDTO>;
        listWebhookDeliveries: (orgId: string, params?: ListWebhookDeliveriesParams, opts?: TokenSvcRequestOptions) => Promise<PageResultDTO<WebhookDeliveryRowDTO>>;
        replayWebhookDelivery: (orgId: string, deliveryId: string, opts?: TokenSvcRequestOptions) => Promise<WebhookDeliveryRowDTO>;
        testWebhook: (orgId: string, dto?: TestWebhookRequestDTO, opts?: TokenSvcRequestOptions) => Promise<TestWebhookResponseDTO>;
        listUsage: (orgId: string, params?: ListUsageParams, opts?: TokenSvcRequestOptions) => Promise<PageResultDTO<UsageEventRowDTO>>;
    };
    readonly apiKeys: {
        listOrgKeys: (orgId: string, opts?: TokenSvcRequestOptions) => Promise<PageResultDTO<ApiKeyRowDTO>>;
        createOrgKey: (orgId: string, dto: CreateOrgApiKeyDTO, opts?: TokenSvcRequestOptions) => Promise<OrgApiKeyIssuedDTO>;
        revokeOrgKey: (orgId: string, keyId: string, opts?: TokenSvcRequestOptions) => Promise<void>;
        listAdminKeys: (opts?: TokenSvcRequestOptions) => Promise<PageResultDTO<ApiKeyRowDTO>>;
        createAdminKey: (dto: CreateAdminApiKeyDTO, opts?: TokenSvcRequestOptions) => Promise<OrgApiKeyIssuedDTO>;
        createScopedKey: (dto: CreateScopedApiKeyDTO, opts?: TokenSvcRequestOptions) => Promise<OrgApiKeyIssuedDTO>;
        revokeAdminKey: (keyId: string, opts?: TokenSvcRequestOptions) => Promise<void>;
    };
    readonly catalog: {
        listLlms: (opts?: TokenSvcRequestOptions) => Promise<PageResultDTO<PublicLlmDTO>>;
        listModels: (params?: ListPublicModelsParams, opts?: TokenSvcRequestOptions) => Promise<PageResultDTO<PublicModelDTO>>;
        listCapabilities: (params?: ListModelCapabilitiesParams, opts?: TokenSvcRequestOptions) => Promise<ModelCapabilityDTO>;
        createLlm: (dto: CreateLlmDTO, opts?: TokenSvcRequestOptions) => Promise<LlmRowDTO>;
        createModel: (dto: CreateModelDTO, opts?: TokenSvcRequestOptions) => Promise<PublicModelDTO>;
        listModelPrices: (modelId: string, opts?: TokenSvcRequestOptions) => Promise<ModelPriceHistoryDTO>;
        setModelPrice: (modelId: string, dto: SetModelPriceDTO, opts?: TokenSvcRequestOptions) => Promise<ModelPriceRowDTO>;
    };
    readonly usage: {
        record: (dto: PostUsageDTO, opts?: TokenSvcRequestOptions) => Promise<UsageEventResponseDTO>;
        recordBatch: (dto: PostUsageBatchDTO, opts?: TokenSvcRequestOptions) => Promise<BatchUsageResponseDTO>;
        recordAdmin: (dto: PostAdminUsageDTO, opts?: TokenSvcRequestOptions) => Promise<UsageEventResponseDTO>;
        recordAdminBatch: (dto: PostAdminUsageBatchDTO, opts?: TokenSvcRequestOptions) => Promise<BatchUsageResponseDTO>;
        getRollups: (orgId: string, params: UsageRollupsParams, opts?: TokenSvcRequestOptions) => Promise<DailyUsageRollupResponseDTO>;
        getByMetadata: (orgId: string, params: UsageByMetadataParams, opts?: TokenSvcRequestOptions) => Promise<UsageByMetadataResponseDTO>;
        getBreakdown: (orgId: string, params: UsageBreakdownParams, opts?: TokenSvcRequestOptions) => Promise<UsageBreakdownResponseDTO>;
        getCrossOrgCostSummary: (params?: CrossOrgCostSummaryParams, opts?: TokenSvcRequestOptions) => Promise<CrossOrgCostSummaryDTO>;
    };
    readonly budget: {
        check: (orgId: string, opts?: TokenSvcRequestOptions) => Promise<CreditVerdictDTO>;
        getBalance: (orgId: string, opts?: TokenSvcRequestOptions) => Promise<CreditVerdictDTO>;
        estimate: (orgId: string, dto: CreditEstimateRequestDTO, opts?: TokenSvcRequestOptions) => Promise<CreditEstimateDTO>;
        getPolicy: (orgId: string, opts?: TokenSvcRequestOptions) => Promise<CreditPolicyDTO>;
        updatePolicy: (orgId: string, dto: UpdateCreditPolicyDTO, opts?: TokenSvcRequestOptions) => Promise<CreditPolicyDTO>;
        setMetering: (orgId: string, dto: SetCreditMeteringDTO, opts?: TokenSvcRequestOptions) => Promise<CreditMeteringResponseDTO>;
        listGrants: (orgId: string, params?: ListCreditGrantsParams, opts?: TokenSvcRequestOptions) => Promise<PageResultDTO<CreditGrantRowDTO>>;
        grant: (orgId: string, dto: CreateCreditGrantDTO, opts?: TokenSvcRequestOptions) => Promise<CreditGrantRowDTO>;
        reserve: (orgId: string, dto: ReserveCreditRequestDTO, opts?: TokenSvcRequestOptions) => Promise<ReserveCreditResponseDTO>;
        release: (orgId: string, dto: ReleaseCreditRequestDTO, opts?: TokenSvcRequestOptions) => Promise<ReleaseCreditResponseDTO>;
        consume: (orgId: string, dto: ConsumeCreditRequestDTO, opts?: TokenSvcRequestOptions) => Promise<ConsumeCreditResponseDTO>;
        extend: (orgId: string, dto: ExtendCreditRequestDTO, opts?: TokenSvcRequestOptions) => Promise<ExtendCreditResponseDTO>;
        reserveOrg: (orgId: string, dto: ReserveCreditRequestDTO, opts?: TokenSvcRequestOptions) => Promise<ReserveCreditResponseDTO>;
        releaseOrg: (orgId: string, dto: ReleaseCreditRequestDTO, opts?: TokenSvcRequestOptions) => Promise<ReleaseCreditResponseDTO>;
        consumeOrg: (orgId: string, dto: ConsumeCreditRequestDTO, opts?: TokenSvcRequestOptions) => Promise<ConsumeCreditResponseDTO>;
        extendOrg: (orgId: string, dto: ExtendCreditRequestDTO, opts?: TokenSvcRequestOptions) => Promise<ExtendCreditResponseDTO>;
        acquireLease: (orgId: string, dto: LeaseCreditRequestDTO, opts?: TokenSvcRequestOptions) => Promise<LeaseCreditResponseDTO>;
        renewLease: (orgId: string, leaseId: string, dto: RenewCreditLeaseRequestDTO, opts?: TokenSvcRequestOptions) => Promise<RenewCreditLeaseResponseDTO>;
    };
    readonly meters: {
        list: (opts?: TokenSvcRequestOptions) => Promise<PageResultDTO<MeterDTO>>;
        create: (dto: CreateMeterDTO, opts?: TokenSvcRequestOptions) => Promise<MeterDTO>;
        update: (id: string, dto: UpdateMeterDTO, opts?: TokenSvcRequestOptions) => Promise<MeterDTO>;
        listRateCards: (meterId: string, opts?: TokenSvcRequestOptions) => Promise<PageResultDTO<MeterRateCardDTO>>;
        createRateCard: (meterId: string, dto: CreateMeterRateCardDTO, opts?: TokenSvcRequestOptions) => Promise<MeterRateCardDTO>;
        publishRateCard: (id: string, opts?: TokenSvcRequestOptions) => Promise<MeterRateCardDTO>;
        retireRateCard: (id: string, opts?: TokenSvcRequestOptions) => Promise<MeterRateCardDTO>;
        simulateRateCard: (id: string, dto: SimulateMeterRateRequestDTO, opts?: TokenSvcRequestOptions) => Promise<SimulateMeterRateResponseDTO>;
        record: (dto: PostMeterEventDTO, opts?: TokenSvcRequestOptions) => Promise<MeterEventResponseDTO>;
        recordBatch: (dto: PostMeterEventBatchDTO, opts?: TokenSvcRequestOptions) => Promise<BatchMeterEventResponseDTO>;
        recordAdmin: (dto: PostAdminMeterEventDTO, opts?: TokenSvcRequestOptions) => Promise<MeterEventResponseDTO>;
        recordAdminBatch: (dto: PostAdminMeterEventBatchDTO, opts?: TokenSvcRequestOptions) => Promise<BatchMeterEventResponseDTO>;
        listOrgEvents: (orgId: string, params?: ListMeterEventsParams, opts?: TokenSvcRequestOptions) => Promise<PageResultDTO<MeterEventRowDTO>>;
        voidEvent: (orgId: string, eventId: string, dto: VoidMeterEventDTO, opts?: TokenSvcRequestOptions) => Promise<MeterEventRowDTO>;
        getOrgRatingSummary: (orgId: string, params: UsageRollupsParams, opts?: TokenSvcRequestOptions) => Promise<OrgPeriodRatingSummaryDTO>;
        orgMeterBreakdown: (orgId: string, params: MeterUsageBreakdownParams, opts?: TokenSvcRequestOptions) => Promise<MeterUsageBreakdownResponseDTO>;
        crossOrgRatingSummary: (params: CrossOrgRatingSummaryParams, opts?: TokenSvcRequestOptions) => Promise<CrossOrgRatingSummaryDTO>;
    };
    readonly plans: {
        list: (opts?: TokenSvcRequestOptions) => Promise<PageResultDTO<PlanDTO>>;
        get: (id: string, opts?: TokenSvcRequestOptions) => Promise<PlanDTO>;
        create: (dto: CreatePlanDTO, opts?: TokenSvcRequestOptions) => Promise<PlanDTO>;
        update: (id: string, dto: UpdatePlanDTO, opts?: TokenSvcRequestOptions) => Promise<PlanDTO>;
        remove: (id: string, opts?: TokenSvcRequestOptions) => Promise<void>;
        getForOrg: (orgId: string, opts?: TokenSvcRequestOptions) => Promise<OrgPlanAssignmentDTO | null>;
        assignToOrg: (orgId: string, dto: AssignOrgPlanDTO, opts?: TokenSvcRequestOptions) => Promise<OrgPlanAssignmentDTO>;
        unassignFromOrg: (orgId: string, opts?: TokenSvcRequestOptions) => Promise<void>;
        getOrgEntitlements: (orgId: string, opts?: TokenSvcRequestOptions) => Promise<OrgEntitlementsSnapshotDTO>;
    };
    readonly entitlements: {
        get: (opts?: TokenSvcRequestOptions) => Promise<OrgEntitlementsSnapshotDTO>;
        hasFeature: (key: string, opts?: TokenSvcRequestOptions) => Promise<boolean>;
        meterUsageSummary: (params: UsageRollupsParams, opts?: TokenSvcRequestOptions) => Promise<OrgPeriodRatingSummaryDTO>;
        meterUsageBreakdown: (params: MeterUsageBreakdownParams, opts?: TokenSvcRequestOptions) => Promise<MeterUsageBreakdownResponseDTO>;
    };
    readonly features: {
        list: (opts?: TokenSvcRequestOptions) => Promise<PageResultDTO<FeatureDefinitionDTO>>;
        get: (id: string, opts?: TokenSvcRequestOptions) => Promise<FeatureDefinitionDTO>;
        create: (dto: CreateFeatureDefinitionDTO, opts?: TokenSvcRequestOptions) => Promise<FeatureDefinitionDTO>;
        update: (id: string, dto: UpdateFeatureDefinitionDTO, opts?: TokenSvcRequestOptions) => Promise<FeatureDefinitionDTO>;
        delete: (id: string, opts?: TokenSvcRequestOptions) => Promise<void>;
    };
    readonly discounts: {
        list: (params?: {
            isActive?: boolean;
        }, opts?: TokenSvcRequestOptions) => Promise<PageResultDTO<DiscountTemplateDTO>>;
        get: (id: string, opts?: TokenSvcRequestOptions) => Promise<DiscountTemplateDTO>;
        create: (dto: CreateDiscountTemplateDTO, opts?: TokenSvcRequestOptions) => Promise<DiscountTemplateDTO>;
        update: (id: string, dto: UpdateDiscountTemplateDTO, opts?: TokenSvcRequestOptions) => Promise<DiscountTemplateDTO>;
        delete: (id: string, opts?: TokenSvcRequestOptions) => Promise<void>;
        listForOrg: (orgId: string, params?: {
            status?: OrgDiscountStatusENUM;
        }, opts?: TokenSvcRequestOptions) => Promise<PageResultDTO<OrgDiscountDTO>>;
        listOrgOwn: (opts?: TokenSvcRequestOptions) => Promise<PageResultDTO<OrgDiscountDTO>>;
        assignToOrg: (orgId: string, dto: CreateOrgDiscountDTO, opts?: TokenSvcRequestOptions) => Promise<OrgDiscountDTO>;
        updateForOrg: (orgId: string, discountId: string, dto: UpdateOrgDiscountDTO, opts?: TokenSvcRequestOptions) => Promise<OrgDiscountDTO>;
        revokeForOrg: (orgId: string, discountId: string, dto?: RevokeOrgDiscountDTO, opts?: TokenSvcRequestOptions) => Promise<OrgDiscountDTO>;
        listApplications: (orgId: string, opts?: TokenSvcRequestOptions) => Promise<PageResultDTO<OrgDiscountApplicationDTO>>;
        previewForOrg: (orgId: string, dto: PreviewOrgDiscountsRequestDTO, opts?: TokenSvcRequestOptions) => Promise<OrgPeriodRatingSummaryDTO>;
    };
    readonly ai: {
        status: (opts?: TokenSvcRequestOptions) => Promise<AiStatusDTO>;
        getSettings: (opts?: TokenSvcRequestOptions) => Promise<AiSettingsDTO>;
        updateSettings: (dto: UpdateAiSettingsDTO, opts?: TokenSvcRequestOptions) => Promise<AiSettingsDTO>;
        getProposal: (id: string, opts?: TokenSvcRequestOptions) => Promise<AiProposalDTO>;
        confirmProposal: (id: string, opts?: TokenSvcRequestOptions) => Promise<AiProposalConfirmResultDTO>;
        cancelProposal: (id: string, opts?: TokenSvcRequestOptions) => Promise<{
            proposalId: string;
            status: 'cancelled';
        }>;
    };
    readonly fees: {
        list: (orgId: string, opts?: TokenSvcRequestOptions) => Promise<PageResultDTO<OrgFeeScheduleDTO>>;
        create: (orgId: string, dto: CreateOrgFeeScheduleDTO, opts?: TokenSvcRequestOptions) => Promise<OrgFeeScheduleDTO>;
        update: (orgId: string, feeId: string, dto: UpdateOrgFeeScheduleDTO, opts?: TokenSvcRequestOptions) => Promise<OrgFeeScheduleDTO>;
        delete: (orgId: string, feeId: string, opts?: TokenSvcRequestOptions) => Promise<void>;
    };
    readonly caps: {
        list: (orgId: string, opts?: TokenSvcRequestOptions) => Promise<PageResultDTO<OrgMeterCapDTO>>;
        create: (orgId: string, dto: CreateOrgMeterCapDTO, opts?: TokenSvcRequestOptions) => Promise<OrgMeterCapDTO>;
        update: (orgId: string, capId: string, dto: UpdateOrgMeterCapDTO, opts?: TokenSvcRequestOptions) => Promise<OrgMeterCapDTO>;
        delete: (orgId: string, capId: string, opts?: TokenSvcRequestOptions) => Promise<void>;
        check: (orgId: string, meterSlug: string, dto?: MeterCapCheckRequestDTO, opts?: TokenSvcRequestOptions) => Promise<MeterCapCheckResponseDTO>;
        checkOrg: (meterSlug: string, dto?: MeterCapCheckRequestDTO, opts?: TokenSvcRequestOptions) => Promise<MeterCapCheckResponseDTO>;
    };
    readonly billingTargets: {
        list: (params?: {
            orgId?: string;
        }, opts?: TokenSvcRequestOptions) => Promise<PageResultDTO<BillingTargetDTO>>;
        get: (id: string, opts?: TokenSvcRequestOptions) => Promise<BillingTargetDTO>;
        create: (dto: CreateBillingTargetDTO, opts?: TokenSvcRequestOptions) => Promise<BillingTargetDTO>;
        update: (id: string, dto: UpdateBillingTargetDTO, opts?: TokenSvcRequestOptions) => Promise<BillingTargetDTO>;
        delete: (id: string, opts?: TokenSvcRequestOptions) => Promise<void>;
        preview: (id: string, dto: PreviewBillingTargetDTO, opts?: TokenSvcRequestOptions) => Promise<PreviewBillingTargetResponseDTO>;
        submit: (id: string, dto: TriggerBillingSubmissionDTO, opts?: TokenSvcRequestOptions) => Promise<BillingSubmissionDTO>;
        listSubmissions: (params?: ListBillingSubmissionsParams, opts?: TokenSvcRequestOptions) => Promise<PageResultDTO<BillingSubmissionDTO>>;
        downloadSubmissionCsv: (submissionId: string, opts?: TokenSvcRequestOptions) => Promise<string>;
        replaySubmission: (submissionId: string, opts?: TokenSvcRequestOptions) => Promise<BillingSubmissionDTO>;
    };
    readonly credit: {
        getPeg: (opts?: TokenSvcRequestOptions) => Promise<CreditPegDTO>;
        setPeg: (dto: SetCreditPegDTO, opts?: TokenSvcRequestOptions) => Promise<CreditPegDTO>;
        listRateCards: (params?: ListCreditRateCardsParams, opts?: TokenSvcRequestOptions) => Promise<PageResultDTO<CreditRateCardDTO>>;
        getRateCard: (id: string, opts?: TokenSvcRequestOptions) => Promise<CreditRateCardDTO>;
        createRateCard: (dto: CreateCreditRateCardDTO, opts?: TokenSvcRequestOptions) => Promise<CreditRateCardDTO>;
        updateRateCard: (id: string, dto: UpdateCreditRateCardDTO, opts?: TokenSvcRequestOptions) => Promise<CreditRateCardDTO>;
        deleteRateCard: (id: string, opts?: TokenSvcRequestOptions) => Promise<void>;
        publishRateCard: (id: string, dto: PublishCreditRateCardDTO, opts?: TokenSvcRequestOptions) => Promise<CreditRateCardDTO>;
        retireRateCard: (id: string, opts?: TokenSvcRequestOptions) => Promise<CreditRateCardDTO>;
        getRateCardMarginReadout: (id: string, opts?: TokenSvcRequestOptions) => Promise<CreditRateCardMarginReadoutDTO>;
        listPublicRateCards: (opts?: TokenSvcRequestOptions) => Promise<PageResultDTO<CreditRateCardDTO>>;
        getReconciliation: (params: CreditReconciliationParams, opts?: TokenSvcRequestOptions) => Promise<CreditReconciliationResponseDTO>;
    };
    readonly exports: {
        list: (params?: ListBillingExportsParams, opts?: TokenSvcRequestOptions) => Promise<PageResultDTO<BillingExportRunRowDTO>>;
        trigger: (orgId: string, dto: TriggerBillingExportDTO, opts?: TokenSvcRequestOptions) => Promise<BillingExportRunRowDTO>;
        createSignedDownloadUrl: (orgId: string, exportId: string, opts?: TokenSvcRequestOptions) => Promise<SignedDownloadUrlDTO>;
    };
    constructor(options: TokenSvcClientOptions);
    private buildHeaders;
    private buildUrl;
    private requestText;
    private request;
}
export declare function createTokenSvcClient(options: TokenSvcClientOptions): TokenSvcClient;
