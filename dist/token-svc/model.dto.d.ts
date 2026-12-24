/**
 * Body of token-svc's create-model endpoint. svc forwards it unchanged, and both
 * services reject unknown fields, so every name here must match token-svc's own DTO.
 */
export declare class CreateModelDTO {
    llmSlug: string;
    slug: string;
    displayName: string;
    maxContextTokens?: number;
    supportsToolCalling?: boolean;
    supportsStructuredOutput?: boolean;
    supportsStreaming?: boolean;
    supportsVision?: boolean;
}
declare const UpdateModelDTO_base: import("@nestjs/common").Type<Partial<Pick<CreateModelDTO, "displayName">>>;
/**
 * Patch DTO for an existing model. Identity fields (llmSlug, slug) are omitted
 * because a model cannot be reassigned to a different LLM or renamed after creation.
 * Capabilities are omitted because token-svc updates them only as a full set.
 */
export declare class UpdateModelDTO extends UpdateModelDTO_base {
}
export declare class ModelRowDTO {
    id: string;
    llmId: string;
    slug: string;
    displayName: string;
    isActive: boolean;
    retiredAt: string | null;
}
export {};
