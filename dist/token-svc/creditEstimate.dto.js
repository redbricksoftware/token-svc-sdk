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
import { IsNumberString, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
/**
 * the credit-denominated replacement for the retired
 * cents pre-flight, `POST /organizations/:orgId/token-svc/budget/check`.
 *
 * The old route answered two questions at once: "what will this call cost?"
 * (priced in the BROWSER, from public catalog micro-cents) and "may this org
 * proceed?" (the cents budget verdict). The cents dimension is gone, so the
 * two split: the verdict half is served by the existing
 * `GET .../token-svc/credit/balance` (`CreditVerdictDTO`), and the pricing
 * half is this pair.
 *
 * The conversion moved to the server deliberately. Credits are token-svc's
 * unit and the peg is its pricing data, so a browser cannot denominate a
 * charge without being handed the pricing internals it would need to do it —
 * and svc already owns the exact formula (`creditEstimate.ts`, contract-tested
 * against token-svc's own). Keeping one implementation is what stops the
 * estimate the user reads from drifting away from the charge they are billed.
 */
export class TokenEstimateDTO {
    inputTokens;
    outputTokens;
    cacheWriteTokens;
    cacheReadTokens;
}
__decorate([
    ApiProperty({ description: 'Prompt tokens, BIGINT-safe stringified.', example: '12000' }),
    IsNumberString({ no_symbols: true }),
    __metadata("design:type", String)
], TokenEstimateDTO.prototype, "inputTokens", void 0);
__decorate([
    ApiProperty({ description: 'Completion tokens, BIGINT-safe stringified.', example: '800' }),
    IsNumberString({ no_symbols: true }),
    __metadata("design:type", String)
], TokenEstimateDTO.prototype, "outputTokens", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Cache-write tokens, BIGINT-safe stringified. Absent means zero.', example: '0' }),
    IsOptional(),
    IsNumberString({ no_symbols: true }),
    __metadata("design:type", String)
], TokenEstimateDTO.prototype, "cacheWriteTokens", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Cache-read tokens, BIGINT-safe stringified. Absent means zero.', example: '0' }),
    IsOptional(),
    IsNumberString({ no_symbols: true }),
    __metadata("design:type", String)
], TokenEstimateDTO.prototype, "cacheReadTokens", void 0);
export class CreditEstimateRequestDTO {
    llm;
    model;
    estimate;
}
__decorate([
    ApiProperty({ description: 'Vendor slug as it appears in the public catalog.', example: 'anthropic' }),
    IsString(),
    MaxLength(128),
    __metadata("design:type", String)
], CreditEstimateRequestDTO.prototype, "llm", void 0);
__decorate([
    ApiProperty({ description: 'Model slug as it appears in the public catalog.', example: 'claude-sonnet-5-6' }),
    IsString(),
    MaxLength(256),
    __metadata("design:type", String)
], CreditEstimateRequestDTO.prototype, "model", void 0);
__decorate([
    ApiProperty({ description: 'Token counts to price.', type: () => TokenEstimateDTO }),
    ValidateNested(),
    Type(() => TokenEstimateDTO),
    __metadata("design:type", TokenEstimateDTO)
], CreditEstimateRequestDTO.prototype, "estimate", void 0);
export class CreditEstimateDTO {
    modelKnown;
    /**
     * Null is a real answer, not an error, and the two null reasons are
     * deliberately NOT distinguished on the wire: an uncatalogued model
     * (`modelKnown: false`) and an unreadable credit peg (`modelKnown: true`)
     * both mean "we will not show a number we cannot stand behind". Showing a
     * confident `0` for either is the failure mode this field exists to avoid.
     */
    estimatedCreditsMicro;
}
__decorate([
    ApiProperty({ description: 'False when the catalog has no current price for (llm, model) — the estimate is then null rather than a misleading zero.', type: Boolean }),
    __metadata("design:type", Boolean)
], CreditEstimateDTO.prototype, "modelKnown", void 0);
__decorate([
    ApiProperty({ description: 'Micro-credits (1 credit = 1_000_000) this call is estimated to consume, BIGINT-safe stringified. Null when it could not be priced.', example: '2500000', nullable: true }),
    IsOptional(),
    IsNumberString({ no_symbols: true }),
    __metadata("design:type", Object)
], CreditEstimateDTO.prototype, "estimatedCreditsMicro", void 0);
