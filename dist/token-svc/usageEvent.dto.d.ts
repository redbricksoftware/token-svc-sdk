export declare class PostUsageDTO {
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
export declare class UsageBalancesDTO {
    day?: string | null;
    week?: string | null;
    month?: string | null;
    year: string;
}
export declare class UsageEventResponseDTO {
    id: string;
    costCents: string | null;
    costUsd: string | null;
    balances: UsageBalancesDTO;
}
export declare class UsageEventRowDTO {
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
