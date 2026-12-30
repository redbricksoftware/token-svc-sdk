import type { ApiKeyClassENUM, ApiKeyScopeModeENUM, BillingModeENUM, BillingSubmissionStatusENUM, BillingTargetCadenceENUM, BillingTargetTypeENUM, ChargeCadenceENUM, ChargeKindENUM, CreditBillingPeriodENUM, CreditCapWindowENUM, CreditGrantSourceENUM, CreditOutagePolicyENUM, CreditOverageStatusENUM, CreditRateCardStatusENUM, DiscountCompoundModeENUM, DiscountCreditImpactENUM, DiscountDurationTypeENUM, DiscountScopeTypeENUM, DiscountStackingModeENUM, DiscountTypeENUM, MappingTransformENUM, MeterAggregationENUM, MeterCapWindowENUM, MeterEventSourceENUM, MeterRateCardStatusENUM, OrgBillingModeENUM, OrgCreditPoolModeENUM, OrgDiscountStatusENUM, PricingModelENUM, TokenApiKeyScopeENUM, TokenBillingExportStatusENUM, TokenBudgetBlockerENUM, WebhookDeliveryStatusENUM, WebhookEventTypeENUM } from './enums.js';
export interface HealthStatusDTO {
    status: string;
}
export interface PageResultDTO<T> {
    items: T[];
    nextCursor: string | null;
}
export interface CursorPageParams {
    limit?: number;
    cursor?: string;
}
export interface CreateOrgDTO {
    id?: string;
    name: string;
    emailRecipients?: string[];
    currency?: string;
    parentOrgId?: string | null;
    billingMode?: OrgBillingModeENUM;
    creditPoolMode?: OrgCreditPoolModeENUM;
    erpEntityCode?: string | null;
    costCenterCode?: string | null;
    externalBillingId?: string | null;
}
export interface UpdateOrgDTO {
    name?: string;
    emailRecipients?: string[];
    currency?: string;
    isActive?: boolean;
    billingExportDayOfMonth?: number;
    billingMode?: OrgBillingModeENUM;
    creditPoolMode?: OrgCreditPoolModeENUM;
    erpEntityCode?: string | null;
    costCenterCode?: string | null;
    externalBillingId?: string | null;
}
export interface OrgRowDTO {
    id: string;
    name: string;
    emailRecipients: string[];
    currency: string;
    isActive: boolean;
    billingExportDayOfMonth: number;
    parentOrgId?: string | null;
    rootOrgId?: string;
    depth?: number;
    billingMode?: OrgBillingModeENUM;
    billingOrgId?: string;
    creditPoolMode?: OrgCreditPoolModeENUM;
    creditPoolOrgId?: string;
    erpEntityCode?: string | null;
    costCenterCode?: string | null;
    externalBillingId?: string | null;
    createdAt: string;
    updatedAt: string;
}
export interface ReparentOrgDTO {
    parentOrgId: string | null;
}
export interface OrgDescendantRowDTO {
    id: string;
    name: string;
    parentOrgId: string | null;
    rootOrgId: string;
    depth: number;
    relativeDepth: number;
    billingMode: OrgBillingModeENUM;
    billingOrgId: string;
    creditPoolMode: OrgCreditPoolModeENUM;
    creditPoolOrgId: string;
    erpEntityCode: string | null;
    costCenterCode: string | null;
    externalBillingId: string | null;
    isActive: boolean;
}
export interface OrgTreeNodeDTO extends OrgRowDTO {
    children: OrgTreeNodeDTO[];
}
export interface OrgEncryptionKeyStatusDTO {
    orgId: string;
    keyVersion: number;
    kekId: string;
    status: 'active' | 'rotated' | 'shredded';
    createdAt: string;
    rotatedAt: string | null;
}
export declare const ALL_API_KEY_PERMISSIONS: readonly ['usage:write', 'usage:read', 'meters:write', 'meters:read', 'credit:reserve', 'credit:read', 'entitlements:read', 'org:manage', 'org:keys:manage', 'org:caps:write', 'org:webhooks:write', 'org:exports:read', 'org:children:manage', 'org:crypto:manage', 'catalog:write', 'plans:write', 'orgs:provision', 'billing:submit', 'billing:read', 'recon:read', 'ai:settings:write', 'platform:keys:manage'];
export type ApiKeyPermission = (typeof ALL_API_KEY_PERMISSIONS)[number];
export interface CreateOrgApiKeyDTO {
    name: string;
    keyClass?: ApiKeyClassENUM.ORG_RUNTIME | ApiKeyClassENUM.ORG_ADMIN;
    scopeMode?: ApiKeyScopeModeENUM.SINGLE_ORG | ApiKeyScopeModeENUM.ORG_SUBTREE;
    permissions?: ApiKeyPermission[];
    expiresAt?: string | null;
}
export interface CreateAdminApiKeyDTO {
    name: string;
    keyClass?: ApiKeyClassENUM.PLATFORM_OPS;
    permissions?: ApiKeyPermission[];
    expiresAt?: string | null;
}
export interface CreateScopedApiKeyDTO {
    name: string;
    keyClass: ApiKeyClassENUM;
    scopeMode: ApiKeyScopeModeENUM;
    orgId?: string | null;
    permissions: ApiKeyPermission[];
    expiresAt?: string | null;
}
export interface OrgApiKeyIssuedDTO {
    id: string;
    keyPrefix: string;
    plaintext: string;
    name: string;
    scope: TokenApiKeyScopeENUM;
    keyClass?: ApiKeyClassENUM;
    scopeMode?: ApiKeyScopeModeENUM;
    permissions?: ApiKeyPermission[];
    expiresAt?: string | null;
    createdAt: string;
}
export interface ApiKeyRowDTO {
    id: string;
    orgId: string | null;
    name: string;
    keyPrefix: string;
    scope: TokenApiKeyScopeENUM;
    keyClass?: ApiKeyClassENUM;
    scopeMode?: ApiKeyScopeModeENUM;
    permissions?: ApiKeyPermission[];
    expiresAt?: string | null;
    lastUsedAt: string | null;
    revokedAt: string | null;
    createdAt: string;
}
export interface UpdateOrgWebhooksDTO {
    alertWebhookUrl?: string | null;
    alertWebhookSecret?: string | null;
    alertEventFilter?: WebhookEventTypeENUM[] | null;
    billingWebhookUrl?: string | null;
    billingWebhookSecret?: string | null;
    emailRecipients?: string[];
    billingExportDayOfMonth?: number;
}
export interface OrgWebhooksDTO {
    orgId: string;
    alertWebhookUrl: string | null;
    alertWebhookConfigured: boolean;
    alertEventFilter?: WebhookEventTypeENUM[] | null;
    billingWebhookUrl: string | null;
    billingWebhookConfigured: boolean;
    emailRecipients: string[];
    billingExportDayOfMonth: number;
}
export interface CreditAlertWebhookEventDTO {
    eventType: WebhookEventTypeENUM.CREDIT_THRESHOLD_REACHED | WebhookEventTypeENUM.CREDIT_SOFT_CAP_REACHED | WebhookEventTypeENUM.CREDIT_HARD_CAP_REACHED | WebhookEventTypeENUM.CREDIT_VELOCITY_CUTOFF_REACHED | WebhookEventTypeENUM.CREDIT_OVERAGE_STARTED | WebhookEventTypeENUM.CREDIT_OVERAGE_CAP_REACHED | WebhookEventTypeENUM.CREDIT_OVERAGE_CLOSED;
    occurredAt: string;
    orgId: string;
    periodKey: string;
    thresholdKind: string;
    spentCredits: string;
    allotmentCredits: string;
    percent?: number;
    window?: 'DAY' | 'WEEK' | 'PERIOD';
}
export interface MeterAlertWebhookEventDTO {
    eventType: WebhookEventTypeENUM.METER_THRESHOLD_REACHED | WebhookEventTypeENUM.METER_SOFT_CAP_REACHED | WebhookEventTypeENUM.METER_HARD_CAP_REACHED;
    occurredAt: string;
    orgId: string;
    capId: string;
    meterSlug: string;
    window: MeterCapWindowENUM;
    windowKey: string;
    thresholdKind: string;
    dimensionKey?: string | null;
    dimensionValue?: string | null;
    usedMicro: string;
    limitMicro: string;
    usedDecimal: string;
    limitDecimal: string;
    percent?: number;
}
export interface TestWebhookEventDTO {
    eventType: WebhookEventTypeENUM.WEBHOOK_TEST;
    occurredAt: string;
    orgId: string;
    message: string;
}
export type TokenSvcWebhookEventDTO = CreditAlertWebhookEventDTO | MeterAlertWebhookEventDTO | TestWebhookEventDTO;
export interface WebhookDeliveryRowDTO {
    id: string;
    orgId: string;
    eventId: string;
    eventType: WebhookEventTypeENUM | string;
    url: string;
    status: WebhookDeliveryStatusENUM;
    httpStatus: number | null;
    latencyMs: number | null;
    attempts: number;
    errorMessage: string | null;
    payload: Record<string, unknown>;
    deliveredAt: string | null;
    createdAt: string;
}
export interface ListWebhookDeliveriesParams extends CursorPageParams {
    eventType?: WebhookEventTypeENUM;
    status?: WebhookDeliveryStatusENUM;
}
export interface TestWebhookRequestDTO {
    message?: string;
}
export interface TestWebhookResponseDTO {
    delivered: boolean;
    delivery: WebhookDeliveryRowDTO;
}
export interface CreateLlmDTO {
    slug: string;
    displayName: string;
}
export interface UpdateLlmDTO {
    displayName?: string;
}
export interface LlmRowDTO {
    id: string;
    slug: string;
    displayName: string;
}
export interface CreateModelDTO {
    llmSlug: string;
    slug: string;
    displayName: string;
    maxContextTokens?: number;
    supportsToolCalling?: boolean;
    supportsStructuredOutput?: boolean;
    supportsStreaming?: boolean;
    supportsVision?: boolean;
}
export interface UpdateModelDTO {
    displayName?: string;
}
export interface ModelRowDTO {
    id: string;
    llmId: string;
    slug: string;
    displayName: string;
    isActive: boolean;
    retiredAt: string | null;
}
export interface SetModelPriceDTO {
    inputMicroCentsPerToken: string;
    outputMicroCentsPerToken: string;
    cacheWriteMicroCentsPerToken: string;
    cacheReadMicroCentsPerToken: string;
    audioSecondMicroCents?: string;
    charMicroCents?: string;
}
export interface ModelPriceRowDTO {
    id: string;
    modelId: string;
    inputMicroCentsPerToken: string;
    outputMicroCentsPerToken: string;
    cacheWriteMicroCentsPerToken: string;
    cacheReadMicroCentsPerToken: string;
    audioSecondMicroCents?: string;
    charMicroCents?: string;
    currency?: string;
    effectiveFrom: string;
    effectiveTo: string | null;
}
export interface ModelPriceHistoryDTO {
    items: ModelPriceRowDTO[];
    nextCursor: string | null;
}
export interface PublicLlmDTO {
    id: string;
    slug: string;
    displayName: string;
}
export interface PublicModelPriceDTO {
    id: string;
    modelId: string;
    inputMicroCentsPerToken: string;
    outputMicroCentsPerToken: string;
    cacheWriteMicroCentsPerToken: string;
    cacheReadMicroCentsPerToken: string;
    audioSecondMicroCents?: string;
    charMicroCents?: string;
    currency?: string;
    effectiveFrom: string;
    effectiveTo: string | null;
}
export interface PublicModelDTO {
    id: string;
    llmId: string;
    slug: string;
    displayName: string;
    isActive: boolean;
    retiredAt: string | null;
    currentPrice: PublicModelPriceDTO | null;
    llm: PublicLlmDTO | null;
}
export interface ListPublicModelsParams {
    llm?: string;
    includeInactive?: boolean;
}
export interface ListModelCapabilitiesParams {
    provider?: string;
    modelSlug?: string;
}
export interface ModelCapabilityDTO {
    provider: string;
    modelSlug: string;
    maxContextTokens: number;
    supportsToolCalling: boolean;
    supportsStructuredOutput: boolean;
    supportsStreaming: boolean;
    supportsVision: boolean;
}
export interface PostUsageDTO {
    name: string;
    description?: string;
    occurredAt: string;
    llm: string;
    model: string;
    inputTokens: string;
    outputTokens: string;
    cacheWriteTokens?: string;
    cacheReadTokens?: string;
    durationSec?: string;
    characterCount?: string;
    idempotencyKey?: string;
    creditReservationId?: string;
    rateCardSlug?: string;
    metadata?: Record<string, unknown>;
}
export interface PostAdminUsageDTO extends PostUsageDTO {
    orgId: string;
    billable?: boolean;
    waivedReason?: string;
}
export interface PostUsageBatchDTO {
    events: PostUsageDTO[];
}
export interface PostAdminUsageBatchDTO {
    events: PostAdminUsageDTO[];
}
export type BatchUsageItemResultDTO = {
    index: number;
    ok: true;
    data: UsageEventResponseDTO;
} | {
    index: number;
    ok: false;
    status: number;
    code: string;
    message: string;
};
export interface BatchUsageResponseDTO {
    succeededCount: number;
    failedCount: number;
    results: BatchUsageItemResultDTO[];
}
export interface UsageBalancesDTO {
    day?: string | null;
    week?: string | null;
    month?: string | null;
    year: string;
}
export interface UsageEventResponseDTO {
    id: string;
    costCents: string | null;
    costUsd: string | null;
    balances: UsageBalancesDTO;
}
export interface UsageEventRowDTO {
    id: string;
    orgId: string;
    occurredAt: string;
    name: string;
    description: string | null;
    modelId: string | null;
    modelPriceId: string | null;
    llm: string;
    model: string;
    inputTokens: string;
    outputTokens: string;
    cacheWriteTokens: string;
    cacheReadTokens: string;
    costCents: string | null;
    currency: string;
    creditsChargedMicro?: string;
    billable?: boolean;
    waivedReason?: string | null;
    idempotencyKey: string | null;
    metadata: Record<string, unknown> | null;
    createdAt: string;
}
export interface ListUsageParams extends CursorPageParams {
    from?: string;
    to?: string;
    llm?: string;
    model?: string;
}
export interface UsageRollupsParams {
    from: string;
    to: string;
}
export interface UsageBreakdownParams {
    from: string;
    to: string;
    by?: 'VENDOR' | 'MODEL';
    includeDescendants?: boolean;
    groupBy?: 'model' | 'org' | 'cost_center' | 'erp_entity';
}
export interface UsageBreakdownBySourceOrgDTO {
    orgId: string;
    orgName: string;
    erpEntityCode: string | null;
    costCenterCode: string | null;
    billingOrgId: string;
    billingMode: OrgBillingModeENUM;
    totalCostCents: string;
}
export interface DailyUsageRollupItemDTO {
    day: string;
    totalCostCents: string;
    totalCreditsMicro: string;
    eventCount: string;
    unknownCostEventCount: string;
}
export interface DailyUsageRollupResponseDTO {
    items: DailyUsageRollupItemDTO[];
    from: string;
    to: string;
    granularity: 'day';
}
export interface UsageBreakdownItemDTO {
    key: string;
    totalCostCents: string;
    totalCreditsMicro: string;
    eventCount: string;
    unknownCostEventCount: string;
}
export interface UsageBreakdownResponseDTO {
    items: UsageBreakdownItemDTO[];
    from: string;
    to: string;
    by: 'VENDOR' | 'MODEL';
    billedHereCostCents?: string;
    billedIndependentlyCostCents?: string;
    bySourceOrg?: UsageBreakdownBySourceOrgDTO[];
}
interface UsageByMetadataBaseParams {
    /** Top-level metadata key: 1 to 64 letters, digits, or `_ . : -`, not beginning with `.`, `:` or `-`. */
    key: string;
    from: string;
    to: string;
    /** 1 to 100, default 20. */
    limit?: number;
    /** A second metadata key, whose different values are counted in each item. */
    distinctKey?: string;
    /** One item for each value and model. */
    splitBy?: 'MODEL';
}
/** `filterKey` and `filterValue` go together: only events with exactly this value under that key. */
export type UsageByMetadataParams = UsageByMetadataBaseParams & ({
    filterKey: string;
    filterValue: string;
} | {
    filterKey?: undefined;
    filterValue?: undefined;
});
export interface UsageSumsDTO {
    totalCostCents: string;
    totalCreditsMicro: string;
    eventCount: string;
    unknownCostEventCount: string;
}
export interface UsageByMetadataItemDTO extends UsageSumsDTO {
    value: string;
    /** Null without `splitBy: 'MODEL'`. */
    vendor: string | null;
    model: string | null;
    /** Null without `distinctKey`. */
    distinctCount: string | null;
}
export interface UsageByMetadataResponseDTO {
    key: string;
    from: string;
    to: string;
    limit: number;
    items: UsageByMetadataItemDTO[];
    /** All events that have the key, also those beyond the limit. */
    totals: UsageSumsDTO & {
        groupCount: string;
    };
    withoutKey: UsageSumsDTO;
}
export interface CrossOrgCostSummaryRowDTO {
    orgId: string;
    cost24hCents: string;
    cost7dCents: string;
    events24h: string;
    events7d: string;
    /** Events whose cost is unknown; the sums do not include them. */
    unknownCostEvents24h: string;
    unknownCostEvents7d: string;
    /** ISO-8601; the last event in the 7 days. */
    lastEventAt: string;
}
export interface CrossOrgCostSummaryDTO {
    asOf: string;
    items: CrossOrgCostSummaryRowDTO[];
    nextCursor: string | null;
}
export interface CrossOrgCostSummaryParams extends CursorPageParams {
    asOf?: string;
}
export interface UpdateOrgBudgetConfigDTO {
    yearlyWarningCents: string;
    yearlyCutoffCents: string;
    monthlyWarningCents?: string | null;
    monthlyCutoffCents?: string | null;
    weeklyWarningCents?: string | null;
    weeklyCutoffCents?: string | null;
    dailyWarningCents?: string | null;
    dailyCutoffCents?: string | null;
}
export interface OrgBudgetConfigDTO {
    orgId: string;
    yearlyWarningCents: string;
    yearlyCutoffCents: string;
    monthlyWarningCents: string | null;
    monthlyCutoffCents: string | null;
    weeklyWarningCents: string | null;
    weeklyCutoffCents: string | null;
    dailyWarningCents: string | null;
    dailyCutoffCents: string | null;
    currency: string;
}
export interface EstimateDTO {
    inputTokens: string;
    outputTokens: string;
    cacheWriteTokens?: string;
    cacheReadTokens?: string;
}
export interface BudgetCheckDTO {
    llm?: string;
    model?: string;
    estimate?: EstimateDTO;
}
export interface BudgetRemainingDTO {
    day: string | null;
    week: string | null;
    month: string | null;
    year: string | null;
}
export interface BudgetVerdictDTO {
    configured: boolean;
    canProceed: boolean;
    warningTriggered: boolean;
    blockedBy: TokenBudgetBlockerENUM | null;
    currency: string;
    estimatedCostCents?: string;
    remaining: BudgetRemainingDTO;
    cap: BudgetRemainingDTO;
}
export interface CreditCapWarningDTO {
    kind: 'DAILY_WARNING' | 'WEEKLY_WARNING' | 'PERIOD_THRESHOLD' | 'METER_SOFT_CAP';
    window?: string | null;
    meterSlug?: string | null;
    used: string;
    limit: string;
}
export interface CreditVerdictDTO {
    configured: boolean;
    canProceed: boolean;
    blockedBy: TokenBudgetBlockerENUM | null;
    boundWindow?: CreditCapWindowENUM | null;
    softCapExceeded?: boolean;
    warnings?: CreditCapWarningDTO[];
    billingMode: BillingModeENUM;
    allotmentCredits: string;
    grantedCredits: string;
    spentCredits: string;
    remainingCredits: string;
    overageCapCredits: string | null;
    effectiveLimitCredits: string;
}
export interface TokenEstimateDTO {
    inputTokens: string;
    outputTokens: string;
    cacheWriteTokens?: string;
    cacheReadTokens?: string;
}
export interface CreditEstimateRequestDTO {
    llm: string;
    model: string;
    estimate: TokenEstimateDTO;
}
export interface CreditEstimateDTO {
    modelKnown: boolean;
    estimatedCreditsMicro: string | null;
}
export interface CreditPolicyDTO {
    orgId: string;
    billingMode: BillingModeENUM;
    billingPeriod: CreditBillingPeriodENUM;
    allotmentCredits: string;
    overageCapCredits: string | null;
    rolloverPercent: number;
    thresholdPercents: number[];
    negotiatedOverageRateMicroCents: string | null;
    dailyCutoffCredits?: string | null;
    weeklyCutoffCredits?: string | null;
    dailyWarningCredits?: string | null;
    weeklyWarningCredits?: string | null;
    outagePolicy?: CreditOutagePolicyENUM;
    degradedCapCreditsMicro?: string | null;
}
export interface UpdateCreditPolicyDTO {
    billingMode?: BillingModeENUM;
    billingPeriod?: CreditBillingPeriodENUM;
    allotmentCredits?: string;
    overageCapCredits?: string | null;
    rolloverPercent?: number;
    negotiatedOverageRateMicroCents?: string | null;
    thresholdPercents?: number[];
    dailyCutoffCredits?: string | null;
    weeklyCutoffCredits?: string | null;
    dailyWarningCredits?: string | null;
    weeklyWarningCredits?: string | null;
    outagePolicy?: CreditOutagePolicyENUM;
    degradedCapCreditsMicro?: string | null;
}
export interface CreditOverageDTO {
    id: string;
    orgId: string;
    periodKey: string;
    periodStart: Date | string;
    periodEnd: Date | string;
    overageCredits: string;
    billingMode: BillingModeENUM;
    status: CreditOverageStatusENUM;
    stripeInvoiceLineRef: string | null;
}
export interface CreateCreditGrantDTO {
    amountCredits: string;
    reason: string;
    idempotencyKey: string;
    actorUserId: string;
}
export interface CreditGrantRowDTO {
    id: string;
    orgId: string;
    source: CreditGrantSourceENUM;
    amountCredits: string;
    grantedAt: string;
    expiresAt: string | null;
    periodKey: string | null;
    metadata: Record<string, unknown>;
    idempotencyKey: string | null;
    createdAt: string;
}
export type ListCreditGrantsParams = CursorPageParams;
export interface SetCreditMeteringDTO {
    metered: boolean;
    reason: string;
}
export interface CreditMeteringResponseDTO {
    metered: boolean;
    changed: boolean;
}
export interface CreditPegDTO {
    id?: string;
    creditValueMicroCents: string;
    effectiveFrom?: string;
    createdBy?: string;
    createdAt?: string;
}
export interface SetCreditPegDTO {
    creditValueMicroCents: string;
    effectiveFrom: string;
    createdBy?: string;
}
export interface CreditRateCardDTO {
    id: string;
    slug: string;
    version: string;
    status: CreditRateCardStatusENUM;
    llmSlug: string;
    modelSlug: string;
    inPerCredit: number;
    outPerCredit: number;
    cacheReadPerCredit: number;
    cacheWritePerCredit: number;
    marginTargetBps: number;
    marginFloorBps: number;
    computedBlendedMarginBps: number | null;
    modelPriceIdAtPublish: string | null;
    rateChangeNote: string | null;
    publishedAt: string | null;
    publishedBy: string | null;
    createdAt: string;
    revision: number;
}
export interface CreateCreditRateCardDTO {
    slug: string;
    version: string;
    llmSlug: string;
    modelSlug: string;
    inPerCredit: number;
    outPerCredit: number;
    cacheReadPerCredit: number;
    cacheWritePerCredit: number;
    marginTargetBps?: number;
    marginFloorBps?: number;
    rateChangeNote?: string;
}
export interface UpdateCreditRateCardDTO {
    expectedRevision: number;
    llmSlug?: string;
    modelSlug?: string;
    inPerCredit?: number;
    outPerCredit?: number;
    cacheReadPerCredit?: number;
    cacheWritePerCredit?: number;
    marginTargetBps?: number;
    marginFloorBps?: number;
    rateChangeNote?: string | null;
}
export interface PublishCreditRateCardDTO {
    expectedRevision: number;
    publishedBy?: string;
}
export interface ListCreditRateCardsParams {
    status?: CreditRateCardStatusENUM;
    llmSlug?: string;
    modelSlug?: string;
}
export interface CreditRateCardMarginPerTypeDTO {
    input: number;
    output: number;
    cacheRead: number;
    cacheWrite: number;
}
export interface CreditRateCardMarginReadoutDTO {
    rateCardId: string;
    slug: string;
    version: string;
    llmSlug: string;
    modelSlug: string;
    modelPriceId: string;
    creditValueMicroCents: string;
    costPerCreditMicroCents: CreditRateCardMarginPerTypeDTO;
    perTypeMarginBps: CreditRateCardMarginPerTypeDTO;
    blendedMarginBps: number;
    marginTargetBps: number;
    marginFloorBps: number;
    admissible: boolean;
}
export interface CreditReconciliationParams {
    orgId?: string;
    from: string;
    to: string;
    groupBy?: 'org' | 'model' | 'period';
}
export interface CreditReconciliationRowDTO {
    key: string;
    eventCount: string;
    totalCreditsMicro: string;
    revenueMicroCents: string;
    costMicroCents: string;
    /** Events whose cost is unknown; costMicroCents does not include them. */
    unknownCostEventCount: string;
    realizedMarginBps: number | null;
}
export interface CreditReconciliationResponseDTO {
    from: string;
    to: string;
    groupBy: 'org' | 'model' | 'period';
    creditValueMicroCents: string | null;
    items: CreditReconciliationRowDTO[];
}
export interface ReserveCreditRequestDTO {
    amountCreditsMicro: string;
    idempotencyKey: string;
}
export interface ReleaseCreditRequestDTO {
    reservationId: string;
}
export interface ConsumeCreditRequestDTO extends ReleaseCreditRequestDTO {
    actualCreditsMicro?: string;
}
export interface ExtendCreditRequestDTO extends ReleaseCreditRequestDTO {
    ttlMs?: number;
}
export interface ReserveCreditResponseDTO {
    configured: boolean;
    canProceed: boolean;
    reservationId: string | null;
    blockedBy: string | null;
    boundWindow: CreditCapWindowENUM | null;
    softCapExceeded?: boolean;
    warnings?: CreditCapWarningDTO[];
    billingMode: BillingModeENUM;
    allotmentCredits: string;
    grantedCredits: string;
    spentCredits: string;
    heldCredits: string;
    remainingCredits: string;
    overageCapCredits: string | null;
    effectiveLimitCredits: string;
}
export interface ReleaseCreditResponseDTO {
    released: boolean;
    status: string;
}
export interface ConsumeCreditResponseDTO {
    consumed: boolean;
    status: string;
    releasedDeltaMicro?: string;
}
export interface ExtendCreditResponseDTO {
    extended: boolean;
    status: string;
    expiresAt: string | null;
}
export interface LeaseCreditRequestDTO {
    amountCreditsMicro: string;
    ttlMs?: number;
    instanceId?: string;
    idempotencyKey?: string;
}
export interface LeaseCreditResponseDTO extends ReserveCreditResponseDTO {
    expiresAt: string | null;
    leaseTtlMs: number;
    outagePolicy?: CreditOutagePolicyENUM;
}
export interface RenewCreditLeaseRequestDTO {
    spentCreditsMicro: string;
    nextAmountCreditsMicro?: string;
    ttlMs?: number;
}
export interface RenewCreditLeaseResponseDTO extends LeaseCreditResponseDTO {
    settledStatus: 'consumed' | 'expired' | 'noop';
    releasedDeltaMicro?: string;
}
export interface TriggerBillingExportDTO {
    period: string;
}
export interface BillingExportBreakdownRowDTO {
    llm: string;
    model: string;
    inputTokens: string;
    outputTokens: string;
    cacheWriteTokens: string;
    cacheReadTokens: string;
    costCents: string;
}
export interface BillingExportNotBilledDTO {
    kind: 'credits' | 'own_key' | 'waived';
    costCents: string;
    eventCount: string;
    unknownCostEventCount?: string;
}
export interface BillingExportLateUsageDTO {
    month: string;
    totalCents: string;
    eventCount: string;
    breakdownByModel: BillingExportBreakdownRowDTO[];
    notBilled?: BillingExportNotBilledDTO[];
}
export interface BillingExportPeriodDTO {
    start: string;
    end: string;
}
export interface BillingExportPayloadDTO {
    orgId: string;
    currency: string;
    period: BillingExportPeriodDTO;
    totalCostCents: string;
    eventCount: number;
    breakdownByModel: BillingExportBreakdownRowDTO[];
    lineItemsUrl: string;
}
export interface BillingExportRunRowDTO {
    id: string;
    orgId: string;
    periodStart: string;
    periodEnd: string;
    totalCostCents: string;
    currency: string;
    eventCount: number;
    unknownCostEventCount?: string;
    lateUsage?: BillingExportLateUsageDTO[];
    notBilled?: BillingExportNotBilledDTO[] | null;
    status: TokenBillingExportStatusENUM;
    attempts: number;
    lastError: string | null;
    deliveredAt: string | null;
    payloadHash: string;
    createdAt: string;
}
export interface ListBillingExportsParams extends CursorPageParams {
    orgId?: string;
    status?: TokenBillingExportStatusENUM;
}
export interface SignedDownloadUrlDTO {
    url: string;
}
export interface MeterDTO {
    id: string;
    slug: string;
    displayName: string;
    unit: string;
    aggregation: MeterAggregationENUM;
    description: string | null;
    featureKey?: string | null;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}
export interface CreateMeterDTO {
    slug: string;
    displayName: string;
    unit: string;
    aggregation: MeterAggregationENUM;
    description?: string;
    featureKey?: string | null;
}
export interface UpdateMeterDTO {
    displayName?: string;
    unit?: string;
    description?: string | null;
    featureKey?: string | null;
    isActive?: boolean;
}
export interface PricingTierDTO {
    upToUnitsMicro: string | null;
    unitPriceMicroCents: string;
    flatFeeCents?: string;
}
export interface MeterRateCardDTO {
    id: string;
    meterId: string;
    orgId: string | null;
    version: string;
    status: MeterRateCardStatusENUM;
    pricingModel: PricingModelENUM;
    currency: string;
    unitPriceMicroCents: string;
    packageSizeMicro: string | null;
    includedQuantityMicro: string;
    includedQuantityDecimal: string;
    minimumChargeCents: string | null;
    maximumChargeCents: string | null;
    tiers: PricingTierDTO[] | null;
    effectiveFrom: string;
    publishedAt: string | null;
    createdAt: string;
}
export interface CreateMeterRateCardDTO {
    orgId?: string | null;
    version: string;
    pricingModel: PricingModelENUM;
    currency?: string;
    unitPriceMicroCents?: string;
    packageSizeMicro?: string | null;
    includedQuantity?: string;
    minimumChargeCents?: string | null;
    maximumChargeCents?: string | null;
    tiers?: PricingTierDTO[] | null;
    effectiveFrom?: string;
}
export interface SimulateMeterRateRequestDTO {
    quantity: string;
}
export interface SimulateMeterRateResponseDTO {
    rateCardId: string;
    pricingModel: PricingModelENUM;
    quantityMicro: string;
    quantityDecimal: string;
    includedQuantityDecimal: string;
    billableQuantityDecimal: string;
    minimumChargeCents: string | null;
    maximumChargeCents: string | null;
    totalMicroCents: string;
    totalCents: string;
    totalUsd: string;
    creditsMicro: string;
}
export interface PostMeterEventDTO {
    meterSlug: string;
    occurredAt: string;
    quantity: string;
    subjectId?: string;
    source?: MeterEventSourceENUM;
    description?: string;
    actorId?: string;
    dimensions?: Record<string, unknown>;
    idempotencyKey?: string;
}
export interface VoidMeterEventDTO {
    reason: string;
}
export interface PostAdminMeterEventDTO extends PostMeterEventDTO {
    orgId: string;
    billable?: boolean;
    waivedReason?: string;
}
export interface PostMeterEventBatchDTO {
    events: PostMeterEventDTO[];
}
export interface PostAdminMeterEventBatchDTO {
    events: PostAdminMeterEventDTO[];
}
export interface MeterEventRowDTO {
    id: string;
    orgId: string;
    meterId: string;
    meterSlug: string;
    occurredAt: string;
    quantityMicro: string;
    quantityDecimal: string;
    subjectId: string | null;
    source: MeterEventSourceENUM;
    description: string | null;
    actorId: string | null;
    dimensions: Record<string, unknown> | null;
    ratedCostMicroCents: string | null;
    ratedCreditsMicro: string | null;
    billable: boolean;
    waivedReason: string | null;
    voidedBy?: string | null;
    voidedAt?: string | null;
    idempotencyKey: string | null;
    createdAt: string;
}
export interface MeterEventResponseDTO {
    id: string;
    replayed: boolean;
    meterSlug: string;
    quantityMicro: string;
    quantityDecimal: string;
    ratedCostMicroCents: string | null;
    ratedCreditsMicro: string | null;
    capWarnings?: CreditCapWarningDTO[];
    hardCapExceeded?: boolean;
}
export type BatchMeterEventItemResultDTO = {
    index: number;
    ok: true;
    data: MeterEventResponseDTO;
} | {
    index: number;
    ok: false;
    status: number;
    code: string;
    message: string;
};
export interface BatchMeterEventResponseDTO {
    succeededCount: number;
    failedCount: number;
    results: BatchMeterEventItemResultDTO[];
}
export interface ListMeterEventsParams extends CursorPageParams {
    meterSlug?: string;
    from?: string;
    to?: string;
}
export interface OrgFeeScheduleDTO {
    id: string;
    orgId: string;
    kind: ChargeKindENUM;
    cadence: ChargeCadenceENUM;
    sku: string;
    name: string;
    amountCents: string;
    currency: string;
    featureKey?: string | null;
    effectiveFrom: string;
    effectiveTo: string | null;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}
export interface CreateOrgFeeScheduleDTO {
    kind: ChargeKindENUM;
    cadence: ChargeCadenceENUM;
    sku: string;
    name: string;
    amountCents: string;
    currency?: string;
    featureKey?: string | null;
    effectiveFrom: string;
    effectiveTo?: string | null;
}
export interface UpdateOrgFeeScheduleDTO {
    name?: string;
    amountCents?: string;
    featureKey?: string | null;
    effectiveTo?: string | null;
    isActive?: boolean;
}
export interface AppliedDiscountLineDTO {
    orgDiscountId: string;
    code: string | null;
    name: string;
    discountType: DiscountTypeENUM;
    scopeType: DiscountScopeTypeENUM;
    amountCents: string;
    amountUsd: string;
    bonusQuantityDecimal?: string;
}
export interface AppliedDiscountSummaryDTO {
    orgDiscountId: string;
    code: string | null;
    name: string;
    discountType: DiscountTypeENUM;
    scopeType: DiscountScopeTypeENUM;
    totalDiscountCents: string;
    totalDiscountUsd: string;
    capReached?: boolean;
}
export interface RatedLineItemDTO {
    kind: 'LLM' | 'METER' | 'BASE_FEE' | 'FLAT_FEE' | 'DISCOUNT';
    sku: string;
    name: string;
    unit: string;
    quantityMicro: string;
    quantityDecimal: string;
    unitPriceMicroCents: string;
    totalCents: string;
    totalUsd: string;
    creditsMicro: string;
    grossCents?: string;
    grossUsd?: string;
    discountCents?: string;
    discountUsd?: string;
    appliedDiscounts?: AppliedDiscountLineDTO[];
    metadata?: Record<string, unknown>;
}
export interface OrgPeriodRatingSummaryDTO {
    orgId: string;
    orgName: string;
    currency: string;
    from: string;
    to: string;
    totalCents: string;
    totalUsd: string;
    subtotalGrossCents?: string;
    subtotalGrossUsd?: string;
    totalDiscountCents?: string;
    totalDiscountUsd?: string;
    discountBreakdown?: AppliedDiscountSummaryDTO[];
    totalCreditsMicro: string;
    lines: RatedLineItemDTO[];
    billedHereCostCents?: string;
    billedIndependentlyCostCents?: string;
    bySourceOrg?: UsageBreakdownBySourceOrgDTO[];
}
export interface OrgMeterCapDTO {
    id: string;
    orgId: string;
    meterSlug: string;
    window: MeterCapWindowENUM;
    dimensionKey: string | null;
    dimensionValue: string | null;
    softCapMicro: string | null;
    hardCapMicro: string | null;
    thresholdPercents?: number[];
    enforceHardCap?: boolean;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}
export interface CreateOrgMeterCapDTO {
    meterSlug: string;
    window: MeterCapWindowENUM;
    dimensionKey?: string | null;
    dimensionValue?: string | null;
    softCap?: string | null;
    hardCap?: string | null;
    thresholdPercents?: number[];
    enforceHardCap?: boolean;
}
export interface UpdateOrgMeterCapDTO {
    softCap?: string | null;
    hardCap?: string | null;
    thresholdPercents?: number[];
    enforceHardCap?: boolean;
    isActive?: boolean;
}
export interface MeterCapCheckRequestDTO {
    additionalQuantity?: string;
    dimensions?: Record<string, unknown>;
}
export interface MeterCapCheckResponseDTO {
    canProceed: boolean;
    softCapExceeded: boolean;
    hardCapExceeded: boolean;
    usedMicro: string;
    softCapMicro: string | null;
    hardCapMicro: string | null;
    window: MeterCapWindowENUM | null;
}
export interface CsvColumnMappingDTO {
    header: string;
    source: string;
    transform?: MappingTransformENUM;
}
export interface CsvTargetConfigDTO {
    type: 'CSV_TEMPLATE';
    delimiter?: string;
    includeHeader?: boolean;
    columns: CsvColumnMappingDTO[];
}
export interface FieldMappingDTO {
    source: string;
    target: string;
    transform?: MappingTransformENUM;
}
export interface HttpMappedTargetConfigDTO {
    type: 'HTTP_MAPPED';
    url: string;
    method?: 'POST' | 'PUT';
    authType?: 'NONE' | 'BEARER' | 'API_KEY_HEADER' | 'HMAC' | 'BASIC';
    authHeaderName?: string;
    authSecret?: string;
    authSecretConfigured?: boolean;
    headers?: Record<string, string>;
    lineItemsKey?: string;
    headerMappings: FieldMappingDTO[];
    lineItemMappings: FieldMappingDTO[];
}
export interface StripeTargetConfigDTO {
    type: 'STRIPE';
    mode: 'METER_EVENTS' | 'INVOICE_ITEMS' | 'BOTH';
    apiKey?: string;
    apiKeyConfigured?: boolean;
    stripeCustomerId: string;
    meterEventMap?: Record<string, string>;
    valueScale?: number;
    discountPresentation?: 'NET_LINES' | 'SEPARATE_DISCOUNT_ITEMS';
}
export type BillingTargetConfigDTO = CsvTargetConfigDTO | HttpMappedTargetConfigDTO | StripeTargetConfigDTO;
export interface BillingTargetDTO {
    id: string;
    orgId: string | null;
    name: string;
    type: BillingTargetTypeENUM;
    cadence: BillingTargetCadenceENUM;
    isActive: boolean;
    config: BillingTargetConfigDTO;
    createdAt: string;
    updatedAt: string;
}
export interface CreateBillingTargetDTO {
    orgId?: string | null;
    name: string;
    type: BillingTargetTypeENUM;
    cadence?: BillingTargetCadenceENUM;
    isActive?: boolean;
    config: BillingTargetConfigDTO;
}
export interface UpdateBillingTargetDTO {
    name?: string;
    cadence?: BillingTargetCadenceENUM;
    isActive?: boolean;
    config?: BillingTargetConfigDTO;
}
export interface BillingSubmissionDTO {
    id: string;
    targetId: string;
    orgId: string;
    periodStart: string;
    periodEnd: string;
    status: BillingSubmissionStatusENUM;
    attempts: number;
    externalRef: string | null;
    totalCents: string;
    lineCount: number;
    outputPreview: string | null;
    lastError: string | null;
    submittedAt: string | null;
    createdAt: string;
}
export interface TriggerBillingSubmissionDTO {
    orgId: string;
    from: string;
    to: string;
    idempotencyKey?: string;
}
export interface PreviewBillingTargetDTO {
    orgId: string;
    from: string;
    to: string;
}
export interface PreviewBillingTargetResponseDTO {
    targetId: string;
    type: BillingTargetTypeENUM;
    contentType: string;
    output: string;
    lineCount: number;
    totalCents: string;
}
export interface ListBillingSubmissionsParams extends CursorPageParams {
    targetId?: string;
    orgId?: string;
    status?: BillingSubmissionStatusENUM;
}
export type EntitlementValue = boolean | number | string | string[];
export interface PlanCreditPolicyDefaultsDTO {
    billingMode?: BillingModeENUM;
    billingPeriod?: CreditBillingPeriodENUM;
    allotmentCredits?: string;
    overageCapCredits?: string | null;
    rolloverPercent?: number;
    thresholdPercents?: number[];
    negotiatedOverageRateMicroCents?: string | null;
    dailyCutoffCredits?: string | null;
    weeklyCutoffCredits?: string | null;
    dailyWarningCredits?: string | null;
    weeklyWarningCredits?: string | null;
    metered?: boolean;
}
export interface PlanFeeDefaultDTO {
    kind: ChargeKindENUM;
    cadence: ChargeCadenceENUM;
    sku: string;
    name: string;
    amountCents: string;
    currency?: string;
    featureKey?: string | null;
}
export interface PlanMeterCapDefaultDTO {
    meterSlug: string;
    window: MeterCapWindowENUM;
    dimensionKey?: string | null;
    dimensionValue?: string | null;
    softCap?: string | null;
    hardCap?: string | null;
    thresholdPercents?: number[];
    enforceHardCap?: boolean;
}
export interface PlanDTO {
    id: string;
    slug: string;
    name: string;
    description: string | null;
    isActive: boolean;
    creditPolicyDefaults: PlanCreditPolicyDefaultsDTO | null;
    feeDefaults: PlanFeeDefaultDTO[];
    meterCapDefaults: PlanMeterCapDefaultDTO[];
    entitlements: Record<string, EntitlementValue>;
    createdAt: string;
    updatedAt: string;
}
export interface CreatePlanDTO {
    slug: string;
    name: string;
    description?: string | null;
    isActive?: boolean;
    creditPolicyDefaults?: PlanCreditPolicyDefaultsDTO | null;
    feeDefaults?: PlanFeeDefaultDTO[];
    meterCapDefaults?: PlanMeterCapDefaultDTO[];
    entitlements?: Record<string, EntitlementValue>;
}
export interface UpdatePlanDTO {
    name?: string;
    description?: string | null;
    isActive?: boolean;
    creditPolicyDefaults?: PlanCreditPolicyDefaultsDTO | null;
    feeDefaults?: PlanFeeDefaultDTO[];
    meterCapDefaults?: PlanMeterCapDefaultDTO[];
    entitlements?: Record<string, EntitlementValue>;
}
export interface OrgPlanAssignmentDTO {
    id: string;
    orgId: string;
    planId: string;
    plan: PlanDTO;
    effectiveFrom: string;
    effectiveTo: string | null;
    entitlementOverrides: Record<string, EntitlementValue>;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}
export interface AssignOrgPlanDTO {
    planId?: string;
    planSlug?: string;
    effectiveFrom?: string;
    applyDefaults?: boolean;
    entitlementOverrides?: Record<string, EntitlementValue>;
    discounts?: AssignOrgDiscountInputDTO[];
    preserveExistingDiscounts?: boolean;
}
export interface OrgMeterCapEntitlementDTO {
    capId: string;
    meterSlug: string;
    meterDisplayName: string;
    unit: string;
    window: MeterCapWindowENUM;
    dimensionKey: string | null;
    dimensionValue: string | null;
    usedDecimal: string;
    softCapDecimal: string | null;
    hardCapDecimal: string | null;
    thresholdPercents: number[];
    enforceHardCap: boolean;
    softCapExceeded: boolean;
    hardCapExceeded: boolean;
    utilizationPercent: number | null;
}
export interface OrgEntitlementsSnapshotDTO {
    orgId: string;
    plan: {
        id: string;
        slug: string;
        name: string;
    } | null;
    assignedAt: string | null;
    effectiveFrom: string | null;
    entitlements: Record<string, EntitlementValue>;
    meterCaps: OrgMeterCapEntitlementDTO[];
    credits: CreditVerdictDTO;
}
export interface MeterUsageBreakdownParams {
    meterSlug: string;
    from: string;
    to: string;
    granularity?: 'day' | 'hour';
    groupBy?: string;
    includeDescendants?: boolean;
}
export interface MeterUsageBucketDTO {
    bucketStart: string;
    quantityMicro: string;
    quantityDecimal: string;
    eventCount: number;
}
export interface MeterUsageDimensionGroupDTO {
    key: string;
    quantityMicro: string;
    quantityDecimal: string;
    eventCount: number;
}
export interface MeterUsageBreakdownResponseDTO {
    orgId: string;
    meterSlug: string;
    unit: string;
    from: string;
    to: string;
    granularity: 'day' | 'hour';
    totalQuantityMicro: string;
    totalQuantityDecimal: string;
    totalEvents: number;
    buckets: MeterUsageBucketDTO[];
    groupBy: string | null;
    groups: MeterUsageDimensionGroupDTO[];
}
export type FeatureValueType = 'boolean' | 'number' | 'string' | 'single_select' | 'multi_select';
export interface FeatureDefinitionDTO {
    id: string;
    key: string;
    name: string;
    description: string | null;
    valueType: FeatureValueType;
    options: string[];
    defaultValue: EntitlementValue | null;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}
export interface CreateFeatureDefinitionDTO {
    key: string;
    name: string;
    description?: string | null;
    valueType: FeatureValueType;
    options?: string[];
    defaultValue?: EntitlementValue | null;
    isActive?: boolean;
}
export interface UpdateFeatureDefinitionDTO {
    name?: string;
    description?: string | null;
    valueType?: FeatureValueType;
    options?: string[];
    defaultValue?: EntitlementValue | null;
    isActive?: boolean;
}
export interface AiChatRequestDTO {
    messages: Array<Record<string, unknown>>;
}
export interface CrossOrgRatingSummaryParams {
    from: string;
    to: string;
    onlyActive?: boolean;
}
export interface CrossOrgRatingRowDTO {
    orgId: string;
    orgName: string;
    currency: string;
    isActive: boolean;
    llmTotalCents: string;
    meterTotalCents: string;
    feeTotalCents: string;
    grossTotalCents?: string;
    discountTotalCents?: string;
    totalCents: string;
    totalUsd: string;
    totalCreditsMicro: string;
    lineCount: number;
}
export interface CrossOrgRatingSummaryDTO {
    from: string;
    to: string;
    orgCount: number;
    llmTotalCents: string;
    meterTotalCents: string;
    feeTotalCents: string;
    grossTotalCents?: string;
    discountTotalCents?: string;
    totalCents: string;
    totalUsd: string;
    totalCreditsMicro: string;
    orgs: CrossOrgRatingRowDTO[];
}
export interface DiscountScopeTargetsDTO {
    meterSlugs?: string[];
    dimensionKey?: string | null;
    dimensionValue?: string | null;
    feeSkus?: string[];
    feeKind?: ChargeKindENUM | null;
    llmSlug?: string | null;
    modelSlug?: string | null;
    featureKeys?: string[];
    sourceOrgIds?: string[];
}
export interface DiscountTemplateDTO {
    id: string;
    code: string;
    name: string;
    description: string | null;
    discountType: DiscountTypeENUM;
    percentBps: number | null;
    amountCents: string | null;
    bonusQuantityMicro: string | null;
    overrideUnitPriceMicroCents: string | null;
    currency: string;
    scopeType: DiscountScopeTypeENUM;
    scopeTargets: DiscountScopeTargetsDTO;
    maxDiscountCentsPerPeriod: string | null;
    maxTotalDiscountCents: string | null;
    minSubtotalCents: string | null;
    stackingMode: DiscountStackingModeENUM;
    compoundMode: DiscountCompoundModeENUM;
    applyOrder: number;
    appliesToCustomRates: boolean;
    creditImpact: DiscountCreditImpactENUM;
    durationType: DiscountDurationTypeENUM;
    durationPeriods: number | null;
    eligiblePlanSlugs: string[] | null;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}
export interface CreateDiscountTemplateDTO {
    code: string;
    name: string;
    description?: string | null;
    discountType: DiscountTypeENUM;
    percentBps?: number | null;
    amountCents?: string | null;
    bonusQuantityMicro?: string | null;
    overrideUnitPriceMicroCents?: string | null;
    currency?: string;
    scopeType: DiscountScopeTypeENUM;
    scopeTargets?: DiscountScopeTargetsDTO;
    maxDiscountCentsPerPeriod?: string | null;
    maxTotalDiscountCents?: string | null;
    minSubtotalCents?: string | null;
    stackingMode?: DiscountStackingModeENUM;
    compoundMode?: DiscountCompoundModeENUM;
    applyOrder?: number;
    appliesToCustomRates?: boolean;
    creditImpact?: DiscountCreditImpactENUM;
    durationType?: DiscountDurationTypeENUM;
    durationPeriods?: number | null;
    eligiblePlanSlugs?: string[] | null;
    isActive?: boolean;
}
export interface UpdateDiscountTemplateDTO {
    name?: string;
    description?: string | null;
    percentBps?: number | null;
    amountCents?: string | null;
    bonusQuantityMicro?: string | null;
    overrideUnitPriceMicroCents?: string | null;
    scopeTargets?: DiscountScopeTargetsDTO;
    maxDiscountCentsPerPeriod?: string | null;
    maxTotalDiscountCents?: string | null;
    minSubtotalCents?: string | null;
    stackingMode?: DiscountStackingModeENUM;
    compoundMode?: DiscountCompoundModeENUM;
    applyOrder?: number;
    appliesToCustomRates?: boolean;
    creditImpact?: DiscountCreditImpactENUM;
    durationType?: DiscountDurationTypeENUM;
    durationPeriods?: number | null;
    eligiblePlanSlugs?: string[] | null;
    isActive?: boolean;
}
export interface OrgDiscountDTO {
    id: string;
    orgId: string;
    templateId: string | null;
    planAssignmentId: string | null;
    keepOnPlanChange: boolean;
    code: string | null;
    name: string;
    description: string | null;
    discountType: DiscountTypeENUM;
    percentBps: number | null;
    amountCents: string | null;
    bonusQuantityMicro: string | null;
    overrideUnitPriceMicroCents: string | null;
    currency: string;
    scopeType: DiscountScopeTypeENUM;
    scopeTargets: DiscountScopeTargetsDTO;
    maxDiscountCentsPerPeriod: string | null;
    maxTotalDiscountCents: string | null;
    minSubtotalCents: string | null;
    stackingMode: DiscountStackingModeENUM;
    compoundMode: DiscountCompoundModeENUM;
    applyOrder: number;
    appliesToCustomRates: boolean;
    creditImpact: DiscountCreditImpactENUM;
    durationType: DiscountDurationTypeENUM;
    durationPeriods: number | null;
    effectiveFrom: string;
    effectiveTo: string | null;
    status: OrgDiscountStatusENUM;
    reason: string | null;
    externalRef: string | null;
    createdBy: string | null;
    revokedAt: string | null;
    revokedBy: string | null;
    revokedReason: string | null;
    lifetimeAppliedCents?: string;
    createdAt: string;
    updatedAt: string;
}
export interface AssignOrgDiscountInputDTO {
    templateId?: string;
    templateCode?: string;
    code?: string | null;
    name?: string;
    description?: string | null;
    discountType?: DiscountTypeENUM;
    percentBps?: number | null;
    amountCents?: string | null;
    bonusQuantityMicro?: string | null;
    overrideUnitPriceMicroCents?: string | null;
    currency?: string;
    scopeType?: DiscountScopeTypeENUM;
    scopeTargets?: DiscountScopeTargetsDTO;
    maxDiscountCentsPerPeriod?: string | null;
    maxTotalDiscountCents?: string | null;
    minSubtotalCents?: string | null;
    stackingMode?: DiscountStackingModeENUM;
    compoundMode?: DiscountCompoundModeENUM;
    applyOrder?: number;
    appliesToCustomRates?: boolean;
    creditImpact?: DiscountCreditImpactENUM;
    durationType?: DiscountDurationTypeENUM;
    durationPeriods?: number | null;
    effectiveFrom?: string;
    effectiveTo?: string | null;
    keepOnPlanChange?: boolean;
    reason?: string | null;
    externalRef?: string | null;
}
export interface CreateOrgDiscountDTO extends AssignOrgDiscountInputDTO {
    planAssignmentId?: string | null;
}
export interface UpdateOrgDiscountDTO {
    name?: string;
    description?: string | null;
    status?: OrgDiscountStatusENUM.ACTIVE | OrgDiscountStatusENUM.PAUSED;
    effectiveTo?: string | null;
    durationPeriods?: number | null;
    maxDiscountCentsPerPeriod?: string | null;
    maxTotalDiscountCents?: string | null;
    keepOnPlanChange?: boolean;
    reason?: string | null;
    externalRef?: string | null;
}
export interface RevokeOrgDiscountDTO {
    reason?: string;
}
export interface OrgDiscountApplicationDTO {
    id: string;
    orgId: string;
    orgDiscountId: string;
    periodStart: string;
    periodEnd: string;
    targetSku: string;
    grossCents: string;
    discountCents: string;
    netCents: string;
    submissionId: string | null;
    createdAt: string;
}
export interface PreviewOrgDiscountsRequestDTO {
    from: string;
    to: string;
    candidateDiscounts?: AssignOrgDiscountInputDTO[];
}
export {};
