import { TokenBudgetBlockerENUM } from '../enums/tokenBudgetBlocker.enum.js';
export declare class EstimateDTO {
    inputTokens: string;
    outputTokens: string;
    cacheWriteTokens?: string;
    cacheReadTokens?: string;
}
export declare class BudgetCheckDTO {
    llm?: string;
    model?: string;
    estimate?: EstimateDTO;
}
export declare class BudgetRemainingDTO {
    day: string | null;
    week: string | null;
    month: string | null;
    year: string | null;
}
export declare class BudgetVerdictDTO {
    configured: boolean;
    canProceed: boolean;
    warningTriggered: boolean;
    blockedBy: TokenBudgetBlockerENUM | null;
    currency: string;
    estimatedCostCents?: string;
    remaining: BudgetRemainingDTO;
    cap: BudgetRemainingDTO;
}
