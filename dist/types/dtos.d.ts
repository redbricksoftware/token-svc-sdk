import type { BillingModeENUM, CreditBillingPeriodENUM, CreditCapWindowENUM, CreditGrantSourceENUM, CreditOverageStatusENUM, TokenApiKeyScopeENUM, TokenBillingExportStatusENUM, TokenBudgetBlockerENUM } from './enums.js';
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
    name: string;
    emailRecipients?: string[];
    currency?: string;
}
export interface UpdateOrgDTO {
    name?: string;
    emailRecipients?: string[];
    currency?: string;
    isActive?: boolean;
    billingExportDayOfMonth?: number;
}
export interface OrgRowDTO {
    id: string;
    name: string;
    emailRecipients: string[];
    currency: string;
    isActive: boolean;
    billingExportDayOfMonth: number;
    createdAt: string;
    updatedAt: string;
}
export interface CreateOrgApiKeyDTO {
    name: string;
}
export interface CreateAdminApiKeyDTO {
    name: string;
}
export interface OrgApiKeyIssuedDTO {
    id: string;
    keyPrefix: string;
    plaintext: string;
    name: string;
    scope: TokenApiKeyScopeENUM;
    createdAt: string;
}
export interface ApiKeyRowDTO {
    id: string;
    orgId: string | null;
    name: string;
    keyPrefix: string;
    scope: TokenApiKeyScopeENUM;
    lastUsedAt: string | null;
    revokedAt: string | null;
    createdAt: string;
}
export interface UpdateOrgWebhooksDTO {
    alertWebhookUrl?: string | null;
    alertWebhookSecret?: string | null;
    billingWebhookUrl?: string | null;
    billingWebhookSecret?: string | null;
    emailRecipients?: string[];
    billingExportDayOfMonth?: number;
}
export interface OrgWebhooksDTO {
    orgId: string;
    alertWebhookUrl: string | null;
    alertWebhookConfigured: boolean;
    billingWebhookUrl: string | null;
    billingWebhookConfigured: boolean;
    emailRecipients: string[];
    billingExportDayOfMonth: number;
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
    metadata?: Record<string, unknown>;
}
export interface PostAdminUsageDTO extends PostUsageDTO {
    orgId: string;
    billable?: boolean;
    waivedReason?: string;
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
}
export interface CrossOrgCostSummaryRowDTO {
    orgId: string;
    cost24hCents: string;
    cost7dCents: string;
    events24h: string;
    events7d: string;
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
export interface CreditVerdictDTO {
    configured: boolean;
    canProceed: boolean;
    blockedBy: TokenBudgetBlockerENUM | null;
    boundWindow?: CreditCapWindowENUM | null;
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
export interface ReserveCreditRequestDTO {
    amountCreditsMicro: string;
    idempotencyKey: string;
}
export interface ReleaseCreditRequestDTO {
    reservationId: string;
}
export interface ReserveCreditResponseDTO {
    configured: boolean;
    canProceed: boolean;
    reservationId: string | null;
    blockedBy: string | null;
    boundWindow: CreditCapWindowENUM | null;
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
}
export interface ExtendCreditResponseDTO {
    extended: boolean;
    status: string;
    expiresAt: string | null;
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
