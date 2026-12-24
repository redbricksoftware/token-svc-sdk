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
import { IsDateString, IsNotEmpty, IsNumberString, IsObject, IsOptional, IsString, MaxLength, } from 'class-validator';
const tokenOpts = { description: 'Integer token count (BIGINT-safe string).', type: String, example: '1000' };
export class PostUsageDTO {
    name;
    description;
    occurredAt;
    llm;
    model;
    inputTokens;
    outputTokens;
    cacheWriteTokens;
    cacheReadTokens;
    durationSec;
    characterCount;
    idempotencyKey;
    metadata;
}
__decorate([
    ApiProperty({ description: 'Caller-supplied event label (e.g. agent name).', type: String, maxLength: 200, example: 'agent-run' }),
    IsNotEmpty(),
    IsString(),
    MaxLength(200),
    __metadata("design:type", String)
], PostUsageDTO.prototype, "name", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Free-text description.', type: String, maxLength: 2000 }),
    IsOptional(),
    IsString(),
    MaxLength(2000),
    __metadata("design:type", String)
], PostUsageDTO.prototype, "description", void 0);
__decorate([
    ApiProperty({ description: 'Client-supplied event time (ISO 8601).', type: String, format: 'date-time', example: '2026-05-09T00:00:00.000Z' }),
    IsDateString(),
    __metadata("design:type", String)
], PostUsageDTO.prototype, "occurredAt", void 0);
__decorate([
    ApiProperty({ description: 'LLM vendor slug.', type: String, example: 'anthropic' }),
    IsNotEmpty(),
    IsString(),
    MaxLength(64),
    __metadata("design:type", String)
], PostUsageDTO.prototype, "llm", void 0);
__decorate([
    ApiProperty({ description: 'Model slug (unique within the LLM).', type: String, example: 'claude-sonnet-5-6' }),
    IsNotEmpty(),
    IsString(),
    MaxLength(64),
    __metadata("design:type", String)
], PostUsageDTO.prototype, "model", void 0);
__decorate([
    ApiProperty(tokenOpts),
    IsNumberString({ no_symbols: true }),
    MaxLength(18),
    __metadata("design:type", String)
], PostUsageDTO.prototype, "inputTokens", void 0);
__decorate([
    ApiProperty(tokenOpts),
    IsNumberString({ no_symbols: true }),
    MaxLength(18),
    __metadata("design:type", String)
], PostUsageDTO.prototype, "outputTokens", void 0);
__decorate([
    ApiPropertyOptional(tokenOpts),
    IsOptional(),
    IsNumberString({ no_symbols: true }),
    MaxLength(18),
    __metadata("design:type", String)
], PostUsageDTO.prototype, "cacheWriteTokens", void 0);
__decorate([
    ApiPropertyOptional(tokenOpts),
    IsOptional(),
    IsNumberString({ no_symbols: true }),
    MaxLength(18),
    __metadata("design:type", String)
], PostUsageDTO.prototype, "cacheReadTokens", void 0);
__decorate([
    ApiPropertyOptional({
        description: 'Audio duration in seconds (decimal allowed) for per-second-billed STT models. Non-token billable unit.',
        type: String,
        example: '12.5',
    }),
    IsOptional(),
    IsNumberString({ no_symbols: false }) // decimals allowed (e.g. "12.5"); no leading sign
    ,
    MaxLength(18),
    __metadata("design:type", String)
], PostUsageDTO.prototype, "durationSec", void 0);
__decorate([
    ApiPropertyOptional({
        description: 'Character count for per-character-billed TTS models. Non-token billable unit.',
        type: String,
        example: '1840',
    }),
    IsOptional(),
    IsNumberString({ no_symbols: true }),
    MaxLength(18),
    __metadata("design:type", String)
], PostUsageDTO.prototype, "characterCount", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Caller-supplied idempotency key.', type: String, maxLength: 200 }),
    IsOptional(),
    IsString(),
    MaxLength(200),
    __metadata("design:type", String)
], PostUsageDTO.prototype, "idempotencyKey", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Free-form metadata; persisted verbatim.', type: 'object', additionalProperties: true }),
    IsOptional(),
    IsObject(),
    __metadata("design:type", Object)
], PostUsageDTO.prototype, "metadata", void 0);
export class UsageBalancesDTO {
    day;
    week;
    month;
    year;
}
__decorate([
    ApiPropertyOptional({ description: 'Cents accrued in the current UTC day.', type: String, nullable: true }),
    __metadata("design:type", Object)
], UsageBalancesDTO.prototype, "day", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Cents accrued in the current ISO week.', type: String, nullable: true }),
    __metadata("design:type", Object)
], UsageBalancesDTO.prototype, "week", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Cents accrued in the current calendar month.', type: String, nullable: true }),
    __metadata("design:type", Object)
], UsageBalancesDTO.prototype, "month", void 0);
__decorate([
    ApiProperty({ description: 'Cents accrued in the current calendar year.', type: String }),
    __metadata("design:type", String)
], UsageBalancesDTO.prototype, "year", void 0);
export class UsageEventResponseDTO {
    id;
    costCents;
    costUsd;
    balances;
}
__decorate([
    ApiProperty({ description: 'Event id.', type: String, format: 'uuid' }),
    __metadata("design:type", String)
], UsageEventResponseDTO.prototype, "id", void 0);
__decorate([
    ApiProperty({ description: 'Computed cost in integer cents; null when the model has no price.', type: String, nullable: true, example: '12345' }),
    __metadata("design:type", Object)
], UsageEventResponseDTO.prototype, "costCents", void 0);
__decorate([
    ApiProperty({ description: 'Computed cost as a display string in USD; null when the model has no price.', type: String, nullable: true, example: '123.45' }),
    __metadata("design:type", Object)
], UsageEventResponseDTO.prototype, "costUsd", void 0);
__decorate([
    ApiProperty({ description: 'Refreshed balances after this event.', type: () => UsageBalancesDTO }),
    __metadata("design:type", UsageBalancesDTO)
], UsageEventResponseDTO.prototype, "balances", void 0);
export class UsageEventRowDTO {
    id;
    orgId;
    occurredAt;
    name;
    description;
    modelId;
    modelPriceId;
    llm;
    model;
    inputTokens;
    outputTokens;
    cacheWriteTokens;
    cacheReadTokens;
    costCents;
    currency;
    idempotencyKey;
    metadata;
    createdAt;
}
__decorate([
    ApiProperty({ description: 'Event id.', type: String, format: 'uuid' }),
    __metadata("design:type", String)
], UsageEventRowDTO.prototype, "id", void 0);
__decorate([
    ApiProperty({ description: 'Owning org id.', type: String, format: 'uuid' }),
    __metadata("design:type", String)
], UsageEventRowDTO.prototype, "orgId", void 0);
__decorate([
    ApiProperty({ description: 'Client-supplied event time.', type: String, format: 'date-time' }),
    __metadata("design:type", String)
], UsageEventRowDTO.prototype, "occurredAt", void 0);
__decorate([
    ApiProperty({ description: 'Event label.', type: String }),
    __metadata("design:type", String)
], UsageEventRowDTO.prototype, "name", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Free-text description.', type: String, nullable: true }),
    __metadata("design:type", Object)
], UsageEventRowDTO.prototype, "description", void 0);
__decorate([
    ApiProperty({ description: 'Resolved model id; null when the model is not in the catalog.', type: String, format: 'uuid', nullable: true }),
    __metadata("design:type", Object)
], UsageEventRowDTO.prototype, "modelId", void 0);
__decorate([
    ApiProperty({ description: 'Frozen price-row id used to compute cost; null when the model has no price.', type: String, format: 'uuid', nullable: true }),
    __metadata("design:type", Object)
], UsageEventRowDTO.prototype, "modelPriceId", void 0);
__decorate([
    ApiProperty({ description: 'LLM slug copied for display.', type: String, example: 'anthropic' }),
    __metadata("design:type", String)
], UsageEventRowDTO.prototype, "llm", void 0);
__decorate([
    ApiProperty({ description: 'Model slug copied for display.', type: String, example: 'claude-sonnet-5-6' }),
    __metadata("design:type", String)
], UsageEventRowDTO.prototype, "model", void 0);
__decorate([
    ApiProperty(tokenOpts),
    __metadata("design:type", String)
], UsageEventRowDTO.prototype, "inputTokens", void 0);
__decorate([
    ApiProperty(tokenOpts),
    __metadata("design:type", String)
], UsageEventRowDTO.prototype, "outputTokens", void 0);
__decorate([
    ApiProperty(tokenOpts),
    __metadata("design:type", String)
], UsageEventRowDTO.prototype, "cacheWriteTokens", void 0);
__decorate([
    ApiProperty(tokenOpts),
    __metadata("design:type", String)
], UsageEventRowDTO.prototype, "cacheReadTokens", void 0);
__decorate([
    ApiProperty({ description: 'Integer cents (BIGINT-safe string); null when the model has no price. Never 0 for that.', type: String, nullable: true }),
    __metadata("design:type", Object)
], UsageEventRowDTO.prototype, "costCents", void 0);
__decorate([
    ApiProperty({ description: 'ISO-4217 currency code.', example: 'USD', type: String }),
    __metadata("design:type", String)
], UsageEventRowDTO.prototype, "currency", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Idempotency key, if supplied.', type: String, nullable: true }),
    __metadata("design:type", Object)
], UsageEventRowDTO.prototype, "idempotencyKey", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Free-form metadata.', type: 'object', additionalProperties: true, nullable: true }),
    __metadata("design:type", Object)
], UsageEventRowDTO.prototype, "metadata", void 0);
__decorate([
    ApiProperty({ description: 'Inserted-at ISO datetime.', type: String, format: 'date-time' }),
    __metadata("design:type", String)
], UsageEventRowDTO.prototype, "createdAt", void 0);
