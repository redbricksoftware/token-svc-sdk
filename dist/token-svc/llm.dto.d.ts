export declare class CreateLlmDTO {
    slug: string;
    displayName: string;
}
declare const UpdateLlmDTO_base: import("@nestjs/common").Type<Partial<Omit<CreateLlmDTO, "slug">>>;
/**
 * Patch DTO for an existing LLM. The slug is the identity key and cannot
 * be changed after creation.
 */
export declare class UpdateLlmDTO extends UpdateLlmDTO_base {
}
export declare class LlmRowDTO {
    id: string;
    slug: string;
    displayName: string;
}
export {};
