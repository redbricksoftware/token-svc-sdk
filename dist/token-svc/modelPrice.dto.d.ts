/**
 * Body of token-svc's set-price endpoint. svc forwards it unchanged and both
 * services reject unknown fields. There is no currency: the catalog is USD-only.
 */
export declare class SetModelPriceDTO {
    inputMicroCentsPerToken: string;
    outputMicroCentsPerToken: string;
    cacheWriteMicroCentsPerToken: string;
    cacheReadMicroCentsPerToken: string;
    audioSecondMicroCents?: string;
    charMicroCents?: string;
}
export declare class ModelPriceRowDTO {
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
export declare class ModelPriceHistoryDTO {
    items: ModelPriceRowDTO[];
    nextCursor: string | null;
}
