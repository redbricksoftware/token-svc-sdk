export declare class PublicLlmDTO {
    id: string;
    slug: string;
    displayName: string;
}
export declare class PublicModelPriceDTO {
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
export declare class PublicModelDTO {
    id: string;
    llmId: string;
    slug: string;
    displayName: string;
    isActive: boolean;
    retiredAt: string | null;
    currentPrice: PublicModelPriceDTO | null;
    llm: PublicLlmDTO | null;
}
