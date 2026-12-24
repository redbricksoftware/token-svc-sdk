var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
export class PublicLlmDTO {
    id;
    slug;
    displayName;
}
__decorate([
    ApiProperty({ description: 'LLM id (UUID).', type: String }),
    __metadata("design:type", String)
], PublicLlmDTO.prototype, "id", void 0);
__decorate([
    ApiProperty({ description: 'Vendor slug.', example: 'anthropic', type: String }),
    __metadata("design:type", String)
], PublicLlmDTO.prototype, "slug", void 0);
__decorate([
    ApiProperty({ description: 'Display name.', example: 'Anthropic', type: String }),
    __metadata("design:type", String)
], PublicLlmDTO.prototype, "displayName", void 0);
export class PublicModelPriceDTO {
    id;
    modelId;
    inputMicroCentsPerToken;
    outputMicroCentsPerToken;
    cacheWriteMicroCentsPerToken;
    cacheReadMicroCentsPerToken;
    audioSecondMicroCents;
    charMicroCents;
    currency;
    effectiveFrom;
    effectiveTo;
}
__decorate([
    ApiProperty({ description: 'Price row id (UUID).', type: String }),
    __metadata("design:type", String)
], PublicModelPriceDTO.prototype, "id", void 0);
__decorate([
    ApiProperty({ description: 'Model id (UUID).', type: String }),
    __metadata("design:type", String)
], PublicModelPriceDTO.prototype, "modelId", void 0);
__decorate([
    ApiProperty({ description: 'Integer micro-cents per token.', example: '300', type: String }),
    __metadata("design:type", String)
], PublicModelPriceDTO.prototype, "inputMicroCentsPerToken", void 0);
__decorate([
    ApiProperty({ description: 'Integer micro-cents per token.', example: '1500', type: String }),
    __metadata("design:type", String)
], PublicModelPriceDTO.prototype, "outputMicroCentsPerToken", void 0);
__decorate([
    ApiProperty({ description: 'Integer micro-cents per token.', example: '0', type: String }),
    __metadata("design:type", String)
], PublicModelPriceDTO.prototype, "cacheWriteMicroCentsPerToken", void 0);
__decorate([
    ApiProperty({ description: 'Integer micro-cents per token.', example: '0', type: String }),
    __metadata("design:type", String)
], PublicModelPriceDTO.prototype, "cacheReadMicroCentsPerToken", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Integer micro-cents per second of audio (speech-to-text). 0 for token-priced models.', type: String, example: '0' }),
    __metadata("design:type", String)
], PublicModelPriceDTO.prototype, "audioSecondMicroCents", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Integer micro-cents per character (text-to-speech). 0 for token-priced models.', type: String, example: '0' }),
    __metadata("design:type", String)
], PublicModelPriceDTO.prototype, "charMicroCents", void 0);
__decorate([
    ApiPropertyOptional({ description: 'ISO-4217 currency code (catalog is USD-only; wire omits it; consumers default to USD).', type: String }),
    __metadata("design:type", String)
], PublicModelPriceDTO.prototype, "currency", void 0);
__decorate([
    ApiProperty({ description: 'Effective-from datetime.', type: String, format: 'date-time' }),
    __metadata("design:type", String)
], PublicModelPriceDTO.prototype, "effectiveFrom", void 0);
__decorate([
    ApiProperty({ description: 'Effective-to datetime, null if current.', type: String, format: 'date-time', nullable: true }),
    __metadata("design:type", Object)
], PublicModelPriceDTO.prototype, "effectiveTo", void 0);
export class PublicModelDTO {
    id;
    llmId;
    slug;
    displayName;
    isActive;
    retiredAt;
    currentPrice;
    llm;
}
__decorate([
    ApiProperty({ description: 'Model id (UUID).', type: String }),
    __metadata("design:type", String)
], PublicModelDTO.prototype, "id", void 0);
__decorate([
    ApiProperty({ description: 'Owning LLM id (UUID).', type: String }),
    __metadata("design:type", String)
], PublicModelDTO.prototype, "llmId", void 0);
__decorate([
    ApiProperty({ description: 'Model slug.', example: 'claude-sonnet-5-6', type: String }),
    __metadata("design:type", String)
], PublicModelDTO.prototype, "slug", void 0);
__decorate([
    ApiProperty({ description: 'Display name.', example: 'Claude Sonnet 5.6', type: String }),
    __metadata("design:type", String)
], PublicModelDTO.prototype, "displayName", void 0);
__decorate([
    ApiProperty({ description: 'Whether the model is currently active.', type: Boolean }),
    __metadata("design:type", Boolean)
], PublicModelDTO.prototype, "isActive", void 0);
__decorate([
    ApiProperty({ description: 'Retirement datetime, null if active.', type: String, format: 'date-time', nullable: true }),
    __metadata("design:type", Object)
], PublicModelDTO.prototype, "retiredAt", void 0);
__decorate([
    ApiProperty({ description: 'Currently active price, null if none.', type: () => PublicModelPriceDTO, nullable: true }),
    __metadata("design:type", Object)
], PublicModelDTO.prototype, "currentPrice", void 0);
__decorate([
    ApiProperty({ description: 'Owning LLM (id/slug/displayName), null if not joined.', type: () => PublicLlmDTO, nullable: true }),
    __metadata("design:type", Object)
], PublicModelDTO.prototype, "llm", void 0);
