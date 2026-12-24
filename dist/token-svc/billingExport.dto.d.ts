import { TokenBillingExportStatusENUM } from '../enums/tokenBillingExportStatus.enum.js';
export declare class TriggerBillingExportDTO {
    period: string;
}
export declare class BillingExportBreakdownRowDTO {
    llm: string;
    model: string;
    inputTokens: string;
    outputTokens: string;
    cacheWriteTokens: string;
    cacheReadTokens: string;
    costCents: string;
}
/** Usage that is in no total: charged in credits, on the org's own key, or waived. For information. */
export declare class BillingExportNotBilledDTO {
    kind: 'credits' | 'own_key' | 'waived';
    costCents: string;
    eventCount: string;
    unknownCostEventCount?: string;
}
/** Usage of an earlier month that was recorded after the export of that month. */
export declare class BillingExportLateUsageDTO {
    month: string;
    totalCents: string;
    eventCount: string;
    breakdownByModel: BillingExportBreakdownRowDTO[];
    notBilled?: BillingExportNotBilledDTO[];
}
export declare class BillingExportPeriodDTO {
    start: string;
    end: string;
}
export declare class BillingExportPayloadDTO {
    orgId: string;
    currency: string;
    period: BillingExportPeriodDTO;
    totalCostCents: string;
    eventCount: number;
    breakdownByModel: BillingExportBreakdownRowDTO[];
    lineItemsUrl: string;
}
export declare class BillingExportRunRowDTO {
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
