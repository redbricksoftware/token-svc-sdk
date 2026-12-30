import type {
  AiProposalConfirmResultDTO,
  AiProposalDTO,
  AiSettingsDTO,
  AiStatusDTO,
  UpdateAiSettingsDTO,
} from '../types/ai.js';
import type { OrgDiscountStatusENUM } from '../types/enums.js';
import type {
  ApiKeyRowDTO,
  AssignOrgPlanDTO,
  BatchMeterEventResponseDTO,
  BatchUsageResponseDTO,
  BillingExportRunRowDTO,
  BillingSubmissionDTO,
  BillingTargetDTO,
  ConsumeCreditRequestDTO,
  ConsumeCreditResponseDTO,
  CreateAdminApiKeyDTO,
  CreateBillingTargetDTO,
  CreateCreditGrantDTO,
  CreateCreditRateCardDTO,
  CreateDiscountTemplateDTO,
  CreateFeatureDefinitionDTO,
  CreateLlmDTO,
  CreateMeterDTO,
  CreateMeterRateCardDTO,
  CreateModelDTO,
  CreateOrgApiKeyDTO,
  CreateOrgDiscountDTO,
  CreateOrgDTO,
  CreateOrgFeeScheduleDTO,
  CreateOrgMeterCapDTO,
  CreatePlanDTO,
  CreateScopedApiKeyDTO,
  CreditEstimateDTO,
  CreditEstimateRequestDTO,
  CreditGrantRowDTO,
  CreditMeteringResponseDTO,
  CreditPegDTO,
  CreditPolicyDTO,
  CreditRateCardDTO,
  CreditRateCardMarginReadoutDTO,
  CreditReconciliationParams,
  CreditReconciliationResponseDTO,
  CreditVerdictDTO,
  CrossOrgCostSummaryDTO,
  CrossOrgCostSummaryParams,
  CrossOrgRatingSummaryDTO,
  CrossOrgRatingSummaryParams,
  CursorPageParams,
  DailyUsageRollupResponseDTO,
  DiscountTemplateDTO,
  ExtendCreditRequestDTO,
  ExtendCreditResponseDTO,
  FeatureDefinitionDTO,
  HealthStatusDTO,
  LeaseCreditRequestDTO,
  LeaseCreditResponseDTO,
  ListBillingExportsParams,
  ListBillingSubmissionsParams,
  ListCreditGrantsParams,
  ListCreditRateCardsParams,
  ListMeterEventsParams,
  ListModelCapabilitiesParams,
  ListWebhookDeliveriesParams,
  ListPublicModelsParams,
  ListUsageParams,
  LlmRowDTO,
  MeterCapCheckRequestDTO,
  MeterCapCheckResponseDTO,
  MeterDTO,
  MeterEventResponseDTO,
  MeterEventRowDTO,
  MeterRateCardDTO,
  MeterUsageBreakdownParams,
  MeterUsageBreakdownResponseDTO,
  ModelCapabilityDTO,
  ModelPriceHistoryDTO,
  ModelPriceRowDTO,
  OrgApiKeyIssuedDTO,
  OrgDescendantRowDTO,
  OrgDiscountApplicationDTO,
  OrgDiscountDTO,
  OrgEncryptionKeyStatusDTO,
  OrgEntitlementsSnapshotDTO,
  OrgFeeScheduleDTO,
  OrgMeterCapDTO,
  OrgPeriodRatingSummaryDTO,
  OrgPlanAssignmentDTO,
  OrgRowDTO,
  OrgTreeNodeDTO,
  OrgWebhooksDTO,
  PageResultDTO,
  PlanDTO,
  PostAdminMeterEventBatchDTO,
  PostAdminMeterEventDTO,
  PostAdminUsageBatchDTO,
  PostAdminUsageDTO,
  PostMeterEventBatchDTO,
  PostMeterEventDTO,
  PostUsageBatchDTO,
  PostUsageDTO,
  PreviewBillingTargetDTO,
  PreviewBillingTargetResponseDTO,
  PreviewOrgDiscountsRequestDTO,
  PublicLlmDTO,
  PublicModelDTO,
  PublishCreditRateCardDTO,
  ReleaseCreditRequestDTO,
  ReleaseCreditResponseDTO,
  RenewCreditLeaseRequestDTO,
  RenewCreditLeaseResponseDTO,
  ReparentOrgDTO,
  ReserveCreditRequestDTO,
  ReserveCreditResponseDTO,
  RevokeOrgDiscountDTO,
  SetCreditMeteringDTO,
  SetCreditPegDTO,
  SetModelPriceDTO,
  SignedDownloadUrlDTO,
  SimulateMeterRateRequestDTO,
  SimulateMeterRateResponseDTO,
  TestWebhookRequestDTO,
  TestWebhookResponseDTO,
  TriggerBillingExportDTO,
  TriggerBillingSubmissionDTO,
  UpdateBillingTargetDTO,
  UpdateCreditPolicyDTO,
  UpdateCreditRateCardDTO,
  UpdateDiscountTemplateDTO,
  UpdateFeatureDefinitionDTO,
  UpdateMeterDTO,
  UpdateOrgDiscountDTO,
  UpdateOrgDTO,
  UpdateOrgFeeScheduleDTO,
  UpdateOrgMeterCapDTO,
  UpdateOrgWebhooksDTO,
  UpdatePlanDTO,
  UsageBreakdownParams,
  UsageByMetadataParams,
  UsageByMetadataResponseDTO,
  UsageBreakdownResponseDTO,
  UsageEventResponseDTO,
  UsageEventRowDTO,
  UsageRollupsParams,
  VoidMeterEventDTO,
  WebhookDeliveryRowDTO,
} from '../types/dtos.js';
import { TokenSvcApiError, toApiError } from './errors.js';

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

const RETRYABLE_STATUSES = new Set([429, 502, 503, 504]);
export const NON_RETRYABLE_429_CODES: ReadonlySet<string> = new Set([
  'METER_HARD_CAP_EXCEEDED',
  'CREDIT_LIMIT_EXCEEDED',
  'HARD_CAP_EXCEEDED',
]);
const MAX_RETRY_DELAY_MS = 30_000;

function parseRetryAfterMs(headerVal: string | null): number | null {
  if (!headerVal) return null;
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

function hasBodyIdempotencyKey(body: unknown): boolean {
  if (typeof body !== 'object' || body === null) return false;
  const maybeKey = (body as { idempotencyKey?: unknown }).idempotencyKey;
  return typeof maybeKey === 'string' && maybeKey.trim().length > 0;
}

function isRetrySafe(method: string, body: unknown, reqOpts?: TokenSvcRequestOptions): boolean {
  const upper = method.toUpperCase();
  if (upper === 'GET' || upper === 'HEAD' || upper === 'OPTIONS') return true;
  if (reqOpts?.idempotencyKey && reqOpts.idempotencyKey.trim().length > 0) return true;
  return hasBodyIdempotencyKey(body);
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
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

function combineSignals(callerSignal: AbortSignal | undefined, timeoutMs: number): {
  signal: AbortSignal;
  cleanup: () => void;
} {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new DOMException('Request timed out', 'AbortError')), timeoutMs);
  const onCallerAbort = () => {
    controller.abort(callerSignal?.reason ?? new DOMException('Aborted', 'AbortError'));
  };
  if (callerSignal) {
    if (callerSignal.aborted) {
      clearTimeout(timer);
      controller.abort(callerSignal.reason ?? new DOMException('Aborted', 'AbortError'));
      return { signal: controller.signal, cleanup: () => {} };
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
  private readonly baseUrl: string;
  private readonly apiKey?: string;
  private readonly adminKey?: string;
  private readonly getHeaders?: TokenSvcClientOptions['getHeaders'];
  private readonly timeoutMs: number;
  private readonly maxRetries: number;
  private readonly retryBaseDelayMs: number;
  private readonly fetchImpl: typeof globalThis.fetch;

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
    list: (params?: { isActive?: boolean }, opts?: TokenSvcRequestOptions) => Promise<PageResultDTO<DiscountTemplateDTO>>;
    get: (id: string, opts?: TokenSvcRequestOptions) => Promise<DiscountTemplateDTO>;
    create: (dto: CreateDiscountTemplateDTO, opts?: TokenSvcRequestOptions) => Promise<DiscountTemplateDTO>;
    update: (id: string, dto: UpdateDiscountTemplateDTO, opts?: TokenSvcRequestOptions) => Promise<DiscountTemplateDTO>;
    delete: (id: string, opts?: TokenSvcRequestOptions) => Promise<void>;
    listForOrg: (orgId: string, params?: { status?: OrgDiscountStatusENUM }, opts?: TokenSvcRequestOptions) => Promise<PageResultDTO<OrgDiscountDTO>>;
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
    cancelProposal: (id: string, opts?: TokenSvcRequestOptions) => Promise<{ proposalId: string; status: 'cancelled' }>;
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
    list: (params?: { orgId?: string }, opts?: TokenSvcRequestOptions) => Promise<PageResultDTO<BillingTargetDTO>>;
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

  constructor(options: TokenSvcClientOptions) {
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
      healthz: (opts) => this.request<HealthStatusDTO>('GET', '/healthz', { skipAuth: true, reqOpts: opts }),
      readyz: (opts) => this.request<HealthStatusDTO>('GET', '/readyz', { skipAuth: true, reqOpts: opts }),
    };

    this.orgs = {
      list: (params, opts) =>
        this.request<PageResultDTO<OrgRowDTO>>('GET', '/v1/admin/organizations', {
          query: params
            ? {
                limit: params.limit !== undefined ? String(params.limit) : undefined,
                cursor: params.cursor,
              }
            : undefined,
          reqOpts: opts,
        }),
      get: (id, opts) => this.request<OrgRowDTO>('GET', `/v1/admin/organizations/${encodeURIComponent(id)}`, { reqOpts: opts }),
      create: (dto, opts) => this.request<OrgRowDTO>('POST', '/v1/admin/organizations', { body: dto, reqOpts: opts }),
      update: (id, dto, opts) =>
        this.request<OrgRowDTO>('PATCH', `/v1/admin/organizations/${encodeURIComponent(id)}`, { body: dto, reqOpts: opts }),
      reparent: (id, dto, opts) =>
        this.request<OrgRowDTO>('POST', `/v1/admin/organizations/${encodeURIComponent(id)}/reparent`, { body: dto, reqOpts: opts }),
      getTree: (id, opts) =>
        this.request<OrgTreeNodeDTO>('GET', `/v1/admin/organizations/${encodeURIComponent(id)}/tree`, { reqOpts: opts }),
      listDescendants: (id, opts) =>
        this.request<PageResultDTO<OrgDescendantRowDTO>>('GET', `/v1/admin/organizations/${encodeURIComponent(id)}/descendants`, { reqOpts: opts }),
      getEncryptionKeyStatus: (orgId, opts) =>
        this.request<OrgEncryptionKeyStatusDTO>('GET', `/v1/organizations/${encodeURIComponent(orgId)}/encryption-key`, { reqOpts: opts }),
      rotateEncryptionKey: (orgId, opts) =>
        this.request<OrgEncryptionKeyStatusDTO>('POST', `/v1/organizations/${encodeURIComponent(orgId)}/encryption-key/rotate`, { reqOpts: opts }),
      getWebhooks: (orgId, opts) =>
        this.request<OrgWebhooksDTO>('GET', `/v1/admin/organizations/${encodeURIComponent(orgId)}/webhooks`, { reqOpts: opts }),
      updateWebhooks: (orgId, dto, opts) =>
        this.request<OrgWebhooksDTO>('PUT', `/v1/admin/organizations/${encodeURIComponent(orgId)}/webhooks`, {
          body: dto,
          reqOpts: opts,
        }),
      listWebhookDeliveries: (orgId, params, opts) =>
        this.request<PageResultDTO<WebhookDeliveryRowDTO>>(
          'GET',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/webhooks/deliveries`,
          {
            query: params
              ? {
                  limit: params.limit !== undefined ? String(params.limit) : undefined,
                  cursor: params.cursor,
                  eventType: params.eventType,
                  status: params.status,
                }
              : undefined,
            reqOpts: opts,
          },
        ),
      replayWebhookDelivery: (orgId, deliveryId, opts) =>
        this.request<WebhookDeliveryRowDTO>(
          'POST',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/webhooks/deliveries/${encodeURIComponent(deliveryId)}/replay`,
          { reqOpts: opts },
        ),
      testWebhook: (orgId, dto, opts) =>
        this.request<TestWebhookResponseDTO>(
          'POST',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/webhooks/test`,
          { body: dto ?? {}, reqOpts: opts },
        ),
      listUsage: (orgId, params, opts) =>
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
            reqOpts: opts,
          },
        ),
    };

    this.apiKeys = {
      listOrgKeys: (orgId, opts) =>
        this.request<PageResultDTO<ApiKeyRowDTO>>(
          'GET',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/api-keys`,
          { reqOpts: opts },
        ),
      createOrgKey: (orgId, dto, opts) =>
        this.request<OrgApiKeyIssuedDTO>(
          'POST',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/api-keys`,
          { body: dto, reqOpts: opts },
        ),
      revokeOrgKey: (orgId, keyId, opts) =>
        this.request<void>(
          'DELETE',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/api-keys/${encodeURIComponent(keyId)}`,
          { reqOpts: opts },
        ),
      listAdminKeys: (opts) => this.request<PageResultDTO<ApiKeyRowDTO>>('GET', '/v1/admin/api-keys', { reqOpts: opts }),
      createAdminKey: (dto, opts) => this.request<OrgApiKeyIssuedDTO>('POST', '/v1/admin/api-keys', { body: dto, reqOpts: opts }),
      createScopedKey: (dto, opts) => this.request<OrgApiKeyIssuedDTO>('POST', '/v1/admin/api-keys/scoped', { body: dto, reqOpts: opts }),
      revokeAdminKey: (keyId, opts) =>
        this.request<void>('DELETE', `/v1/admin/api-keys/${encodeURIComponent(keyId)}`, { reqOpts: opts }),
    };

    this.catalog = {
      listLlms: (opts) => this.request<PageResultDTO<PublicLlmDTO>>('GET', '/v1/catalog/llms', { reqOpts: opts }),
      listModels: (params, opts) =>
        this.request<PageResultDTO<PublicModelDTO>>('GET', '/v1/catalog/models', {
          query: params
            ? {
                llm: params.llm,
                includeInactive: params.includeInactive !== undefined ? String(params.includeInactive) : undefined,
              }
            : undefined,
          reqOpts: opts,
        }),
      listCapabilities: (params, opts) =>
        this.request<ModelCapabilityDTO>('GET', '/v1/catalog/models/capabilities', {
          query: params
            ? {
                provider: params.provider,
                modelSlug: params.modelSlug,
              }
            : undefined,
          reqOpts: opts,
        }),
      createLlm: (dto, opts) => this.request<LlmRowDTO>('POST', '/v1/admin/catalog/llms', { body: dto, reqOpts: opts }),
      createModel: (dto, opts) => this.request<PublicModelDTO>('POST', '/v1/admin/catalog/models', { body: dto, reqOpts: opts }),
      listModelPrices: (modelId, opts) =>
        this.request<ModelPriceHistoryDTO>(
          'GET',
          `/v1/admin/catalog/models/${encodeURIComponent(modelId)}/prices`,
          { reqOpts: opts },
        ),
      setModelPrice: (modelId, dto, opts) =>
        this.request<ModelPriceRowDTO>(
          'POST',
          `/v1/admin/catalog/models/${encodeURIComponent(modelId)}/prices`,
          { body: dto, reqOpts: opts },
        ),
    };

    this.usage = {
      record: (dto, opts) => this.request<UsageEventResponseDTO>('POST', '/v1/usage', { body: dto, authKind: 'org', reqOpts: opts }),
      recordBatch: (dto, opts) =>
        this.request<BatchUsageResponseDTO>('POST', '/v1/usage/batch', { body: dto, authKind: 'org', reqOpts: opts }),
      recordAdmin: (dto, opts) => this.request<UsageEventResponseDTO>('POST', '/v1/admin/usage', { body: dto, reqOpts: opts }),
      recordAdminBatch: (dto, opts) =>
        this.request<BatchUsageResponseDTO>('POST', '/v1/admin/usage/batch', { body: dto, reqOpts: opts }),
      getRollups: (orgId, params, opts) =>
        this.request<DailyUsageRollupResponseDTO>(
          'GET',
          `/v1/admin/usage/${encodeURIComponent(orgId)}/rollups`,
          { query: { from: params.from, to: params.to }, reqOpts: opts },
        ),
      getByMetadata: (orgId, params, opts) =>
        this.request<UsageByMetadataResponseDTO>('GET', `/v1/admin/usage/${encodeURIComponent(orgId)}/by-metadata`, {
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
      getBreakdown: (orgId, params, opts) =>
        this.request<UsageBreakdownResponseDTO>(
          'GET',
          `/v1/admin/usage/${encodeURIComponent(orgId)}/breakdown`,
          {
            query: {
              from: params.from,
              to: params.to,
              by: params.by,
              includeDescendants: params.includeDescendants !== undefined ? String(params.includeDescendants) : undefined,
              groupBy: params.groupBy,
            },
            reqOpts: opts,
          },
        ),
      getCrossOrgCostSummary: (params, opts) =>
        this.request<CrossOrgCostSummaryDTO>('GET', '/v1/admin/cost/cross-org-summary', {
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
      check: (orgId, opts) =>
        this.request<CreditVerdictDTO>('POST', `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/check`, { reqOpts: opts }),
      getBalance: (orgId, opts) =>
        this.request<CreditVerdictDTO>('GET', `/v1/organizations/${encodeURIComponent(orgId)}/credit/balance`, {
          authKind: 'org',
          reqOpts: opts,
        }),
      estimate: (orgId, dto, opts) =>
        this.request<CreditEstimateDTO>('POST', `/v1/organizations/${encodeURIComponent(orgId)}/credit/estimate`, {
          body: dto,
          authKind: 'org',
          reqOpts: opts,
        }),
      getPolicy: (orgId, opts) =>
        this.request<CreditPolicyDTO>('GET', `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/policy`, { reqOpts: opts }),
      updatePolicy: (orgId, dto, opts) =>
        this.request<CreditPolicyDTO>('PATCH', `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/policy`, {
          body: dto,
          reqOpts: opts,
        }),
      setMetering: (orgId, dto, opts) =>
        this.request<CreditMeteringResponseDTO>(
          'PUT',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/metering`,
          { body: dto, reqOpts: opts },
        ),
      listGrants: (orgId, params, opts) =>
        this.request<PageResultDTO<CreditGrantRowDTO>>(
          'GET',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/grants`,
          {
            query: params
              ? {
                  limit: params.limit !== undefined ? String(params.limit) : undefined,
                  cursor: params.cursor,
                }
              : undefined,
            reqOpts: opts,
          },
        ),
      grant: (orgId, dto, opts) =>
        this.request<CreditGrantRowDTO>('POST', `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/grants`, {
          body: dto,
          reqOpts: opts,
        }),
      reserve: (orgId, dto, opts) =>
        this.request<ReserveCreditResponseDTO>(
          'POST',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/reserve`,
          { body: dto, reqOpts: opts },
        ),
      release: (orgId, dto, opts) =>
        this.request<ReleaseCreditResponseDTO>(
          'POST',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/release`,
          { body: dto, reqOpts: opts },
        ),
      consume: (orgId, dto, opts) =>
        this.request<ConsumeCreditResponseDTO>(
          'POST',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/consume`,
          { body: dto, reqOpts: opts },
        ),
      extend: (orgId, dto, opts) =>
        this.request<ExtendCreditResponseDTO>(
          'POST',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/credit/extend`,
          { body: dto, reqOpts: opts },
        ),
      reserveOrg: (orgId, dto, opts) =>
        this.request<ReserveCreditResponseDTO>(
          'POST',
          `/v1/organizations/${encodeURIComponent(orgId)}/credit/reserve`,
          { body: dto, authKind: 'org', reqOpts: opts },
        ),
      releaseOrg: (orgId, dto, opts) =>
        this.request<ReleaseCreditResponseDTO>(
          'POST',
          `/v1/organizations/${encodeURIComponent(orgId)}/credit/release`,
          { body: dto, authKind: 'org', reqOpts: opts },
        ),
      consumeOrg: (orgId, dto, opts) =>
        this.request<ConsumeCreditResponseDTO>(
          'POST',
          `/v1/organizations/${encodeURIComponent(orgId)}/credit/consume`,
          { body: dto, authKind: 'org', reqOpts: opts },
        ),
      extendOrg: (orgId, dto, opts) =>
        this.request<ExtendCreditResponseDTO>(
          'POST',
          `/v1/organizations/${encodeURIComponent(orgId)}/credit/extend`,
          { body: dto, authKind: 'org', reqOpts: opts },
        ),
      acquireLease: (orgId, dto, opts) =>
        this.request<LeaseCreditResponseDTO>(
          'POST',
          `/v1/organizations/${encodeURIComponent(orgId)}/credit/lease`,
          { body: dto, authKind: 'org', reqOpts: opts },
        ),
      renewLease: (orgId, leaseId, dto, opts) =>
        this.request<RenewCreditLeaseResponseDTO>(
          'POST',
          `/v1/organizations/${encodeURIComponent(orgId)}/credit/lease/${encodeURIComponent(leaseId)}/renew`,
          { body: dto, authKind: 'org', reqOpts: opts },
        ),
    };

    this.credit = {
      getPeg: (opts) => this.request<CreditPegDTO>('GET', '/v1/admin/credit/peg', { reqOpts: opts }),
      setPeg: (dto, opts) => this.request<CreditPegDTO>('POST', '/v1/admin/credit/peg', { body: dto, reqOpts: opts }),
      listRateCards: (params, opts) =>
        this.request<PageResultDTO<CreditRateCardDTO>>('GET', '/v1/admin/credit/rate-cards', {
          query: params
            ? {
                status: params.status,
                llmSlug: params.llmSlug,
                modelSlug: params.modelSlug,
              }
            : undefined,
          reqOpts: opts,
        }),
      getRateCard: (id, opts) =>
        this.request<CreditRateCardDTO>('GET', `/v1/admin/credit/rate-cards/${encodeURIComponent(id)}`, { reqOpts: opts }),
      createRateCard: (dto, opts) =>
        this.request<CreditRateCardDTO>('POST', '/v1/admin/credit/rate-cards', { body: dto, reqOpts: opts }),
      updateRateCard: (id, dto, opts) =>
        this.request<CreditRateCardDTO>('PATCH', `/v1/admin/credit/rate-cards/${encodeURIComponent(id)}`, {
          body: dto,
          reqOpts: opts,
        }),
      deleteRateCard: (id, opts) =>
        this.request<void>('DELETE', `/v1/admin/credit/rate-cards/${encodeURIComponent(id)}`, { reqOpts: opts }),
      publishRateCard: (id, dto, opts) =>
        this.request<CreditRateCardDTO>('POST', `/v1/admin/credit/rate-cards/${encodeURIComponent(id)}/publish`, {
          body: dto,
          reqOpts: opts,
        }),
      retireRateCard: (id, opts) =>
        this.request<CreditRateCardDTO>('POST', `/v1/admin/credit/rate-cards/${encodeURIComponent(id)}/retire`, {
          reqOpts: opts,
        }),
      getRateCardMarginReadout: (id, opts) =>
        this.request<CreditRateCardMarginReadoutDTO>(
          'GET',
          `/v1/admin/credit/rate-cards/${encodeURIComponent(id)}/margin-readout`,
          { reqOpts: opts },
        ),
      listPublicRateCards: (opts) =>
        this.request<PageResultDTO<CreditRateCardDTO>>('GET', '/v1/credit/rate-cards', {
          authKind: 'org',
          reqOpts: opts,
        }),
      getReconciliation: (params, opts) =>
        this.request<CreditReconciliationResponseDTO>('GET', '/v1/admin/credit/reconciliation', {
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
      list: (params, opts) =>
        this.request<PageResultDTO<BillingExportRunRowDTO>>('GET', '/v1/admin/billing-exports', {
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
      trigger: (orgId, dto, opts) =>
        this.request<BillingExportRunRowDTO>(
          'POST',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/billing-export/run`,
          { query: { period: dto.period }, reqOpts: opts },
        ),
      createSignedDownloadUrl: (orgId, exportId, opts) =>
        this.request<SignedDownloadUrlDTO>(
          'POST',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/exports/${encodeURIComponent(exportId)}/signed-url`,
          { reqOpts: opts },
        ),
    };

    this.meters = {
      list: (opts) => this.request<PageResultDTO<MeterDTO>>('GET', '/v1/admin/meters', { reqOpts: opts }),
      create: (dto, opts) => this.request<MeterDTO>('POST', '/v1/admin/meters', { body: dto, reqOpts: opts }),
      update: (id, dto, opts) =>
        this.request<MeterDTO>('PATCH', `/v1/admin/meters/${encodeURIComponent(id)}`, { body: dto, reqOpts: opts }),
      listRateCards: (meterId, opts) =>
        this.request<PageResultDTO<MeterRateCardDTO>>(
          'GET',
          `/v1/admin/meters/${encodeURIComponent(meterId)}/rate-cards`,
          { reqOpts: opts },
        ),
      createRateCard: (meterId, dto, opts) =>
        this.request<MeterRateCardDTO>(
          'POST',
          `/v1/admin/meters/${encodeURIComponent(meterId)}/rate-cards`,
          { body: dto, reqOpts: opts },
        ),
      publishRateCard: (id, opts) =>
        this.request<MeterRateCardDTO>(
          'POST',
          `/v1/admin/meters/rate-cards/${encodeURIComponent(id)}/publish`,
          { reqOpts: opts },
        ),
      retireRateCard: (id, opts) =>
        this.request<MeterRateCardDTO>(
          'POST',
          `/v1/admin/meters/rate-cards/${encodeURIComponent(id)}/retire`,
          { reqOpts: opts },
        ),
      simulateRateCard: (id, dto, opts) =>
        this.request<SimulateMeterRateResponseDTO>(
          'POST',
          `/v1/admin/meters/rate-cards/${encodeURIComponent(id)}/simulate`,
          { body: dto, reqOpts: opts },
        ),
      record: (dto, opts) =>
        this.request<MeterEventResponseDTO>('POST', '/v1/meter-events', { body: dto, authKind: 'org', reqOpts: opts }),
      recordBatch: (dto, opts) =>
        this.request<BatchMeterEventResponseDTO>('POST', '/v1/meter-events/batch', {
          body: dto,
          authKind: 'org',
          reqOpts: opts,
        }),
      recordAdmin: (dto, opts) =>
        this.request<MeterEventResponseDTO>('POST', '/v1/admin/meter-events', { body: dto, reqOpts: opts }),
      recordAdminBatch: (dto, opts) =>
        this.request<BatchMeterEventResponseDTO>('POST', '/v1/admin/meter-events/batch', { body: dto, reqOpts: opts }),
      listOrgEvents: (orgId, params, opts) =>
        this.request<PageResultDTO<MeterEventRowDTO>>(
          'GET',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/meter-events`,
          {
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
          },
        ),
      voidEvent: (orgId, eventId, dto, opts) =>
        this.request<MeterEventRowDTO>(
          'POST',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/meter-events/${encodeURIComponent(eventId)}/void`,
          { body: dto, reqOpts: opts },
        ),
      getOrgRatingSummary: (orgId, params, opts) =>
        this.request<OrgPeriodRatingSummaryDTO>(
          'GET',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/rating-summary`,
          { query: { from: params.from, to: params.to }, reqOpts: opts },
        ),
      orgMeterBreakdown: (orgId, params, opts) =>
        this.request<MeterUsageBreakdownResponseDTO>(
          'GET',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/meter-usage/breakdown`,
          {
            query: {
              meterSlug: params.meterSlug,
              from: params.from,
              to: params.to,
              granularity: params.granularity,
              groupBy: params.groupBy,
              includeDescendants: params.includeDescendants !== undefined ? String(params.includeDescendants) : undefined,
            },
            reqOpts: opts,
          },
        ),
      crossOrgRatingSummary: (params, opts) =>
        this.request<CrossOrgRatingSummaryDTO>(
          'GET',
          '/v1/admin/rating/cross-org-summary',
          {
            query: {
              from: params.from,
              to: params.to,
              onlyActive: params.onlyActive !== undefined ? String(params.onlyActive) : undefined,
            },
            reqOpts: opts,
          },
        ),
    };

    this.plans = {
      list: (opts) => this.request<PageResultDTO<PlanDTO>>('GET', '/v1/admin/plans', { reqOpts: opts }),
      get: (id, opts) => this.request<PlanDTO>('GET', `/v1/admin/plans/${encodeURIComponent(id)}`, { reqOpts: opts }),
      create: (dto, opts) => this.request<PlanDTO>('POST', '/v1/admin/plans', { body: dto, reqOpts: opts }),
      update: (id, dto, opts) =>
        this.request<PlanDTO>('PATCH', `/v1/admin/plans/${encodeURIComponent(id)}`, { body: dto, reqOpts: opts }),
      remove: (id, opts) => this.request<void>('DELETE', `/v1/admin/plans/${encodeURIComponent(id)}`, { reqOpts: opts }),
      getForOrg: (orgId, opts) =>
        this.request<OrgPlanAssignmentDTO | null>(
          'GET',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/plan`,
          { reqOpts: opts },
        ),
      assignToOrg: (orgId, dto, opts) =>
        this.request<OrgPlanAssignmentDTO>(
          'PUT',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/plan`,
          { body: dto, reqOpts: opts },
        ),
      unassignFromOrg: (orgId, opts) =>
        this.request<void>('DELETE', `/v1/admin/organizations/${encodeURIComponent(orgId)}/plan`, { reqOpts: opts }),
      getOrgEntitlements: (orgId, opts) =>
        this.request<OrgEntitlementsSnapshotDTO>(
          'GET',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/entitlements`,
          { reqOpts: opts },
        ),
    };

    this.entitlements = {
      get: (opts) =>
        this.request<OrgEntitlementsSnapshotDTO>('GET', '/v1/entitlements', { authKind: 'org', reqOpts: opts }),
      hasFeature: async (key, opts) => {
        const snap = await this.entitlements.get(opts);
        return Boolean(snap.entitlements[key]);
      },
      meterUsageSummary: (params, opts) =>
        this.request<OrgPeriodRatingSummaryDTO>('GET', '/v1/meter-usage/summary', {
          query: { from: params.from, to: params.to },
          authKind: 'org',
          reqOpts: opts,
        }),
      meterUsageBreakdown: (params, opts) =>
        this.request<MeterUsageBreakdownResponseDTO>('GET', '/v1/meter-usage/breakdown', {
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
      list: (opts) =>
        this.request<PageResultDTO<FeatureDefinitionDTO>>('GET', '/v1/admin/features', {
          authKind: 'admin',
          reqOpts: opts,
        }),
      get: (id, opts) =>
        this.request<FeatureDefinitionDTO>('GET', `/v1/admin/features/${encodeURIComponent(id)}`, {
          authKind: 'admin',
          reqOpts: opts,
        }),
      create: (dto, opts) =>
        this.request<FeatureDefinitionDTO>('POST', '/v1/admin/features', {
          authKind: 'admin',
          body: dto,
          reqOpts: opts,
        }),
      update: (id, dto, opts) =>
        this.request<FeatureDefinitionDTO>('PATCH', `/v1/admin/features/${encodeURIComponent(id)}`, {
          authKind: 'admin',
          body: dto,
          reqOpts: opts,
        }),
      delete: (id, opts) =>
        this.request<void>('DELETE', `/v1/admin/features/${encodeURIComponent(id)}`, {
          authKind: 'admin',
          reqOpts: opts,
        }),
    };

    this.discounts = {
      list: (params, opts) =>
        this.request<PageResultDTO<DiscountTemplateDTO>>('GET', '/v1/admin/discounts', {
          authKind: 'admin',
          query: params?.isActive !== undefined ? { isActive: String(params.isActive) } : undefined,
          reqOpts: opts,
        }),
      get: (id, opts) =>
        this.request<DiscountTemplateDTO>('GET', `/v1/admin/discounts/${encodeURIComponent(id)}`, {
          authKind: 'admin',
          reqOpts: opts,
        }),
      create: (dto, opts) =>
        this.request<DiscountTemplateDTO>('POST', '/v1/admin/discounts', {
          authKind: 'admin',
          body: dto,
          reqOpts: opts,
        }),
      update: (id, dto, opts) =>
        this.request<DiscountTemplateDTO>('PATCH', `/v1/admin/discounts/${encodeURIComponent(id)}`, {
          authKind: 'admin',
          body: dto,
          reqOpts: opts,
        }),
      delete: (id, opts) =>
        this.request<void>('DELETE', `/v1/admin/discounts/${encodeURIComponent(id)}`, {
          authKind: 'admin',
          reqOpts: opts,
        }),
      listForOrg: (orgId, params, opts) =>
        this.request<PageResultDTO<OrgDiscountDTO>>(
          'GET',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/discounts`,
          {
            authKind: 'admin',
            query: params?.status ? { status: params.status } : undefined,
            reqOpts: opts,
          },
        ),
      listOrgOwn: (opts) =>
        this.request<PageResultDTO<OrgDiscountDTO>>('GET', '/v1/discounts', {
          authKind: 'org',
          reqOpts: opts,
        }),
      assignToOrg: (orgId, dto, opts) =>
        this.request<OrgDiscountDTO>(
          'POST',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/discounts`,
          {
            authKind: 'admin',
            body: dto,
            reqOpts: opts,
          },
        ),
      updateForOrg: (orgId, discountId, dto, opts) =>
        this.request<OrgDiscountDTO>(
          'PATCH',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/discounts/${encodeURIComponent(discountId)}`,
          {
            authKind: 'admin',
            body: dto,
            reqOpts: opts,
          },
        ),
      revokeForOrg: (orgId, discountId, dto, opts) =>
        this.request<OrgDiscountDTO>(
          'POST',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/discounts/${encodeURIComponent(discountId)}/revoke`,
          {
            authKind: 'admin',
            body: dto ?? {},
            reqOpts: opts,
          },
        ),
      listApplications: (orgId, opts) =>
        this.request<PageResultDTO<OrgDiscountApplicationDTO>>(
          'GET',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/discount-applications`,
          {
            authKind: 'admin',
            reqOpts: opts,
          },
        ),
      previewForOrg: (orgId, dto, opts) =>
        this.request<OrgPeriodRatingSummaryDTO>(
          'POST',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/discounts/preview`,
          {
            authKind: 'admin',
            body: dto,
            reqOpts: opts,
          },
        ),
    };

    this.ai = {
      status: (opts) => this.request<AiStatusDTO>('GET', '/v1/ai/status', { reqOpts: opts }),
      getSettings: (opts) =>
        this.request<AiSettingsDTO>('GET', '/v1/admin/ai/settings', {
          authKind: 'admin',
          reqOpts: opts,
        }),
      updateSettings: (dto, opts) =>
        this.request<AiSettingsDTO>('PUT', '/v1/admin/ai/settings', {
          authKind: 'admin',
          body: dto,
          reqOpts: opts,
        }),
      getProposal: (id, opts) =>
        this.request<AiProposalDTO>('GET', `/v1/admin/ai/proposals/${encodeURIComponent(id)}`, {
          authKind: 'admin',
          reqOpts: opts,
        }),
      confirmProposal: (id, opts) =>
        this.request<AiProposalConfirmResultDTO>(
          'POST',
          `/v1/admin/ai/proposals/${encodeURIComponent(id)}/confirm`,
          { authKind: 'admin', body: {}, reqOpts: opts },
        ),
      cancelProposal: (id, opts) =>
        this.request<{ proposalId: string; status: 'cancelled' }>(
          'DELETE',
          `/v1/admin/ai/proposals/${encodeURIComponent(id)}`,
          { authKind: 'admin', reqOpts: opts },
        ),
    };

    this.fees = {
      list: (orgId, opts) =>
        this.request<PageResultDTO<OrgFeeScheduleDTO>>(
          'GET',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/fee-schedules`,
          { reqOpts: opts },
        ),
      create: (orgId, dto, opts) =>
        this.request<OrgFeeScheduleDTO>(
          'POST',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/fee-schedules`,
          { body: dto, reqOpts: opts },
        ),
      update: (orgId, feeId, dto, opts) =>
        this.request<OrgFeeScheduleDTO>(
          'PATCH',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/fee-schedules/${encodeURIComponent(feeId)}`,
          { body: dto, reqOpts: opts },
        ),
      delete: (orgId, feeId, opts) =>
        this.request<void>(
          'DELETE',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/fee-schedules/${encodeURIComponent(feeId)}`,
          { reqOpts: opts },
        ),
    };

    this.caps = {
      list: (orgId, opts) =>
        this.request<PageResultDTO<OrgMeterCapDTO>>(
          'GET',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/meter-caps`,
          { reqOpts: opts },
        ),
      create: (orgId, dto, opts) =>
        this.request<OrgMeterCapDTO>(
          'POST',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/meter-caps`,
          { body: dto, reqOpts: opts },
        ),
      update: (orgId, capId, dto, opts) =>
        this.request<OrgMeterCapDTO>(
          'PATCH',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/meter-caps/${encodeURIComponent(capId)}`,
          { body: dto, reqOpts: opts },
        ),
      delete: (orgId, capId, opts) =>
        this.request<void>(
          'DELETE',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/meter-caps/${encodeURIComponent(capId)}`,
          { reqOpts: opts },
        ),
      check: (orgId, meterSlug, dto, opts) =>
        this.request<MeterCapCheckResponseDTO>(
          'POST',
          `/v1/admin/organizations/${encodeURIComponent(orgId)}/meters/${encodeURIComponent(meterSlug)}/check`,
          { body: dto ?? {}, reqOpts: opts },
        ),
      checkOrg: (meterSlug, dto, opts) =>
        this.request<MeterCapCheckResponseDTO>(
          'POST',
          `/v1/meters/${encodeURIComponent(meterSlug)}/check`,
          { body: dto ?? {}, authKind: 'org', reqOpts: opts },
        ),
    };

    this.billingTargets = {
      list: (params, opts) =>
        this.request<PageResultDTO<BillingTargetDTO>>('GET', '/v1/admin/billing-targets', {
          query: params ? { orgId: params.orgId } : undefined,
          reqOpts: opts,
        }),
      get: (id, opts) =>
        this.request<BillingTargetDTO>('GET', `/v1/admin/billing-targets/${encodeURIComponent(id)}`, { reqOpts: opts }),
      create: (dto, opts) =>
        this.request<BillingTargetDTO>('POST', '/v1/admin/billing-targets', { body: dto, reqOpts: opts }),
      update: (id, dto, opts) =>
        this.request<BillingTargetDTO>('PATCH', `/v1/admin/billing-targets/${encodeURIComponent(id)}`, {
          body: dto,
          reqOpts: opts,
        }),
      delete: (id, opts) =>
        this.request<void>('DELETE', `/v1/admin/billing-targets/${encodeURIComponent(id)}`, { reqOpts: opts }),
      preview: (id, dto, opts) =>
        this.request<PreviewBillingTargetResponseDTO>(
          'POST',
          `/v1/admin/billing-targets/${encodeURIComponent(id)}/preview`,
          { body: dto, reqOpts: opts },
        ),
      submit: (id, dto, opts) =>
        this.request<BillingSubmissionDTO>('POST', `/v1/admin/billing-targets/${encodeURIComponent(id)}/submit`, {
          body: dto,
          reqOpts: opts,
        }),
      listSubmissions: (params, opts) =>
        this.request<PageResultDTO<BillingSubmissionDTO>>('GET', '/v1/admin/billing-submissions', {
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
      downloadSubmissionCsv: (submissionId, opts) =>
        this.requestText('GET', `/v1/admin/billing-submissions/${encodeURIComponent(submissionId)}/csv`, {
          accept: 'text/csv',
          reqOpts: opts,
        }),
      replaySubmission: (submissionId, opts) =>
        this.request<BillingSubmissionDTO>(
          'POST',
          `/v1/admin/billing-submissions/${encodeURIComponent(submissionId)}/replay`,
          { reqOpts: opts },
        ),
    };
  }

  private async buildHeaders(opts: {
    skipAuth?: boolean;
    authKind?: 'org' | 'admin';
    hasBody?: boolean;
    accept?: string;
    reqOpts?: TokenSvcRequestOptions;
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
    if (opts.reqOpts?.idempotencyKey) {
      headers['Idempotency-Key'] = opts.reqOpts.idempotencyKey;
    }
    if (opts.reqOpts?.headers) {
      Object.assign(headers, opts.reqOpts.headers);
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

  private async requestText(
    method: string,
    path: string,
    opts: {
      query?: Record<string, string | undefined>;
      body?: unknown;
      skipAuth?: boolean;
      authKind?: 'org' | 'admin';
      accept?: string;
      reqOpts?: TokenSvcRequestOptions;
    } = {},
  ): Promise<string> {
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
              const errCode =
                typeof errBody === 'object' && errBody !== null && typeof (errBody as { code?: unknown }).code === 'string'
                  ? (errBody as { code: string }).code
                  : undefined;
              if (errCode && NON_RETRYABLE_429_CODES.has(errCode)) {
                throw toApiError(res.status, errBody, `token-svc returned HTTP ${res.status}`);
              }
            } else {
              void res.body?.cancel().catch(() => undefined);
            }
            const retryAfter = parseRetryAfterMs(res.headers.get('retry-after'));
            const fallbackDelay = Math.min(
              this.retryBaseDelayMs * 2 ** attempt * (0.5 + Math.random() * 0.5),
              MAX_RETRY_DELAY_MS,
            );
            cleanup();
            await sleep(retryAfter ?? fallbackDelay, opts.reqOpts?.signal);
            continue;
          }
          const errBody = await readResponseBody(res);
          throw toApiError(res.status, errBody, `token-svc returned HTTP ${res.status}`);
        }

        if (res.status === 204) return '';
        return await res.text();
      } catch (err) {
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
      } finally {
        cleanup();
      }
    }

    throw new Error('token-svc request exhausted retry loop unexpectedly');
  }

  private async request<T>(
    method: string,
    path: string,
    opts: {
      query?: Record<string, string | undefined>;
      body?: unknown;
      skipAuth?: boolean;
      authKind?: 'org' | 'admin';
      reqOpts?: TokenSvcRequestOptions;
    } = {},
  ): Promise<T> {
    const text = await this.requestText(method, path, { ...opts, accept: 'application/json' });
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
