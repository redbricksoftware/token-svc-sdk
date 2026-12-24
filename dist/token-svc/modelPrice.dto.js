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
import { IsNumberString, IsOptional } from 'class-validator';
const microOpts = { description: 'Integer micro-cents per token (BIGINT-safe string).', type: String, example: '1500' };
/**
 * Body of token-svc's set-price endpoint. svc forwards it unchanged and both
 * services reject unknown fields. There is no currency: the catalog is USD-only.
 */
export class SetModelPriceDTO {
    inputMicroCentsPerToken;
    outputMicroCentsPerToken;
    cacheWriteMicroCentsPerToken;
    cacheReadMicroCentsPerToken;
    audioSecondMicroCents;
    charMicroCents;
}
__decorate([
    ApiProperty(microOpts),
    IsNumberString({ no_symbols: true }),
    __metadata("design:type", String)
], SetModelPriceDTO.prototype, "inputMicroCentsPerToken", void 0);
__decorate([
    ApiProperty(microOpts),
    IsNumberString({ no_symbols: true }),
    __metadata("design:type", String)
], SetModelPriceDTO.prototype, "outputMicroCentsPerToken", void 0);
__decorate([
    ApiProperty(microOpts),
    IsNumberString({ no_symbols: true }),
    __metadata("design:type", String)
], SetModelPriceDTO.prototype, "cacheWriteMicroCentsPerToken", void 0);
__decorate([
    ApiProperty(microOpts),
    IsNumberString({ no_symbols: true }),
    __metadata("design:type", String)
], SetModelPriceDTO.prototype, "cacheReadMicroCentsPerToken", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Integer micro-cents per second of audio (speech-to-text). token-svc stores 0 when omitted, so send the current rate to keep it.', type: String, example: '0' }),
    IsOptional(),
    IsNumberString({ no_symbols: true }),
    __metadata("design:type", String)
], SetModelPriceDTO.prototype, "audioSecondMicroCents", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Integer micro-cents per character (text-to-speech). token-svc stores 0 when omitted, so send the current rate to keep it.', type: String, example: '0' }),
    IsOptional(),
    IsNumberString({ no_symbols: true }),
    __metadata("design:type", String)
], SetModelPriceDTO.prototype, "charMicroCents", void 0);
export class ModelPriceRowDTO {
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
    ApiProperty({ description: 'Price row id.', type: String, format: 'uuid' }),
    __metadata("design:type", String)
], ModelPriceRowDTO.prototype, "id", void 0);
__decorate([
    ApiProperty({ description: 'Owning model id.', type: String, format: 'uuid' }),
    __metadata("design:type", String)
], ModelPriceRowDTO.prototype, "modelId", void 0);
__decorate([
    ApiProperty(microOpts),
    __metadata("design:type", String)
], ModelPriceRowDTO.prototype, "inputMicroCentsPerToken", void 0);
__decorate([
    ApiProperty(microOpts),
    __metadata("design:type", String)
], ModelPriceRowDTO.prototype, "outputMicroCentsPerToken", void 0);
__decorate([
    ApiProperty(microOpts),
    __metadata("design:type", String)
], ModelPriceRowDTO.prototype, "cacheWriteMicroCentsPerToken", void 0);
__decorate([
    ApiProperty(microOpts),
    __metadata("design:type", String)
], ModelPriceRowDTO.prototype, "cacheReadMicroCentsPerToken", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Integer micro-cents per second of audio (speech-to-text). 0 for token-priced models.', type: String, example: '0' }),
    __metadata("design:type", String)
], ModelPriceRowDTO.prototype, "audioSecondMicroCents", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Integer micro-cents per character (text-to-speech). 0 for token-priced models.', type: String, example: '0' }),
    __metadata("design:type", String)
], ModelPriceRowDTO.prototype, "charMicroCents", void 0);
__decorate([
    ApiPropertyOptional({ description: 'ISO-4217 currency code (catalog is USD-only; wire omits it; consumers default to USD).', type: String }),
    __metadata("design:type", String)
], ModelPriceRowDTO.prototype, "currency", void 0);
__decorate([
    ApiProperty({ description: 'Effective-from datetime.', type: String, format: 'date-time' }),
    __metadata("design:type", String)
], ModelPriceRowDTO.prototype, "effectiveFrom", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Effective-to datetime; null = current.', type: String, format: 'date-time', nullable: true }),
    __metadata("design:type", Object)
], ModelPriceRowDTO.prototype, "effectiveTo", void 0);
export class ModelPriceHistoryDTO {
    items;
    nextCursor;
}
__decorate([
    ApiProperty({ type: [ModelPriceRowDTO], description: 'Price history rows, newest first.' }),
    __metadata("design:type", Array)
], ModelPriceHistoryDTO.prototype, "items", void 0);
__decorate([
    ApiProperty({ type: String, nullable: true, description: 'Cursor for next page; null when no more results.' }),
    __metadata("design:type", Object)
], ModelPriceHistoryDTO.prototype, "nextCursor", void 0);
