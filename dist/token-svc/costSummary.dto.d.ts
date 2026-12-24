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
