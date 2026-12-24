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
import { IsArray, IsNumberString, IsString, Length, Matches, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { TokenBillingExportStatusENUM } from '../enums/tokenBillingExportStatus.enum.js';
const tokenOpts = { description: 'Integer token count (BIGINT-safe string).', type: String };
const moneyOpts = { description: 'Integer cents (BIGINT-safe string).', type: String };
export class TriggerBillingExportDTO {
    period;
}
__decorate([
    ApiProperty({ description: 'Calendar month to export, formatted YYYY-MM.', example: '2026-04', type: String }),
    IsString(),
    Length(7, 7),
    Matches(/^\d{4}-(0[1-9]|1[0-2])$/),
    __metadata("design:type", String)
], TriggerBillingExportDTO.prototype, "period", void 0);
export class BillingExportBreakdownRowDTO {
    llm;
    model;
    inputTokens;
    outputTokens;
    cacheWriteTokens;
    cacheReadTokens;
    costCents;
}
__decorate([
    ApiProperty({ description: 'LLM slug.', type: String, example: 'anthropic' }),
    IsString(),
    __metadata("design:type", String)
], BillingExportBreakdownRowDTO.prototype, "llm", void 0);
__decorate([
    ApiProperty({ description: 'Model slug.', type: String, example: 'claude-sonnet-5-6' }),
    IsString(),
    __metadata("design:type", String)
], BillingExportBreakdownRowDTO.prototype, "model", void 0);
__decorate([
    ApiProperty(tokenOpts),
    IsNumberString({ no_symbols: true }),
    __metadata("design:type", String)
], BillingExportBreakdownRowDTO.prototype, "inputTokens", void 0);
__decorate([
    ApiProperty(tokenOpts),
    IsNumberString({ no_symbols: true }),
    __metadata("design:type", String)
], BillingExportBreakdownRowDTO.prototype, "outputTokens", void 0);
__decorate([
    ApiProperty(tokenOpts),
    IsNumberString({ no_symbols: true }),
    __metadata("design:type", String)
], BillingExportBreakdownRowDTO.prototype, "cacheWriteTokens", void 0);
__decorate([
    ApiProperty(tokenOpts),
    IsNumberString({ no_symbols: true }),
    __metadata("design:type", String)
], BillingExportBreakdownRowDTO.prototype, "cacheReadTokens", void 0);
__decorate([
    ApiProperty(moneyOpts),
    IsNumberString({ no_symbols: true }),
    __metadata("design:type", String)
], BillingExportBreakdownRowDTO.prototype, "costCents", void 0);
/** Usage that is in no total: charged in credits, on the org's own key, or waived. For information. */
export class BillingExportNotBilledDTO {
    kind;
    costCents;
    eventCount;
    unknownCostEventCount;
}
__decorate([
    ApiProperty({ description: 'credits: it was charged in credits. own_key: the vendor bills it to the org. waived: it is free.', enum: ['credits', 'own_key', 'waived'] }),
    __metadata("design:type", String)
], BillingExportNotBilledDTO.prototype, "kind", void 0);
__decorate([
    ApiProperty(moneyOpts),
    __metadata("design:type", String)
], BillingExportNotBilledDTO.prototype, "costCents", void 0);
__decorate([
    ApiProperty({ description: 'Event count (BIGINT-safe string).', type: String }),
    __metadata("design:type", String)
], BillingExportNotBilledDTO.prototype, "eventCount", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Those with an unknown cost, if any (BIGINT-safe string).', type: String }),
    __metadata("design:type", String)
], BillingExportNotBilledDTO.prototype, "unknownCostEventCount", void 0);
/** Usage of an earlier month that was recorded after the export of that month. */
export class BillingExportLateUsageDTO {
    month;
    totalCents;
    eventCount;
    breakdownByModel;
    notBilled;
}
__decorate([
    ApiProperty({ description: 'The month it belongs to, YYYY-MM.', type: String, example: '2026-04' }),
    __metadata("design:type", String)
], BillingExportLateUsageDTO.prototype, "month", void 0);
__decorate([
    ApiProperty(moneyOpts),
    __metadata("design:type", String)
], BillingExportLateUsageDTO.prototype, "totalCents", void 0);
__decorate([
    ApiProperty({ description: 'Event count (BIGINT-safe string).', type: String }),
    __metadata("design:type", String)
], BillingExportLateUsageDTO.prototype, "eventCount", void 0);
__decorate([
    ApiProperty({ description: 'Cost breakdown by model.', type: () => [BillingExportBreakdownRowDTO] }),
    __metadata("design:type", Array)
], BillingExportLateUsageDTO.prototype, "breakdownByModel", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Only if there is any.', type: () => [BillingExportNotBilledDTO] }),
    __metadata("design:type", Array)
], BillingExportLateUsageDTO.prototype, "notBilled", void 0);
export class BillingExportPeriodDTO {
    start;
    end;
}
__decorate([
    ApiProperty({ description: 'Period start (inclusive UTC).', type: String, format: 'date-time' }),
    __metadata("design:type", String)
], BillingExportPeriodDTO.prototype, "start", void 0);
__decorate([
    ApiProperty({ description: 'Period end (exclusive UTC).', type: String, format: 'date-time' }),
    __metadata("design:type", String)
], BillingExportPeriodDTO.prototype, "end", void 0);
export class BillingExportPayloadDTO {
    orgId;
    currency;
    period;
    totalCostCents;
    eventCount;
    breakdownByModel;
    lineItemsUrl;
}
__decorate([
    ApiProperty({ description: 'Owning org id.', type: String, format: 'uuid' }),
    __metadata("design:type", String)
], BillingExportPayloadDTO.prototype, "orgId", void 0);
__decorate([
    ApiProperty({ description: 'ISO-4217 currency code.', type: String, example: 'USD' }),
    __metadata("design:type", String)
], BillingExportPayloadDTO.prototype, "currency", void 0);
__decorate([
    ApiProperty({ description: 'Period covered by this export.', type: () => BillingExportPeriodDTO }),
    __metadata("design:type", BillingExportPeriodDTO)
], BillingExportPayloadDTO.prototype, "period", void 0);
__decorate([
    ApiProperty(moneyOpts),
    __metadata("design:type", String)
], BillingExportPayloadDTO.prototype, "totalCostCents", void 0);
__decorate([
    ApiProperty({ description: 'Total event count in the period.', type: Number }),
    __metadata("design:type", Number)
], BillingExportPayloadDTO.prototype, "eventCount", void 0);
__decorate([
    ApiProperty({ description: 'Cost breakdown by model.', type: () => [BillingExportBreakdownRowDTO] }),
    IsArray(),
    ValidateNested({ each: true }),
    Type(() => BillingExportBreakdownRowDTO),
    __metadata("design:type", Array)
], BillingExportPayloadDTO.prototype, "breakdownByModel", void 0);
__decorate([
    ApiProperty({ description: 'Presigned URL for the line-item CSV.', type: String }),
    __metadata("design:type", String)
], BillingExportPayloadDTO.prototype, "lineItemsUrl", void 0);
export class BillingExportRunRowDTO {
    id;
    orgId;
    periodStart;
    periodEnd;
    totalCostCents;
    currency;
    eventCount;
    unknownCostEventCount;
    lateUsage;
    notBilled;
    status;
    attempts;
    lastError;
    deliveredAt;
    payloadHash;
    createdAt;
}
__decorate([
    ApiProperty({ description: 'Run id.', type: String, format: 'uuid' }),
    __metadata("design:type", String)
], BillingExportRunRowDTO.prototype, "id", void 0);
__decorate([
    ApiProperty({ description: 'Owning org id.', type: String, format: 'uuid' }),
    __metadata("design:type", String)
], BillingExportRunRowDTO.prototype, "orgId", void 0);
__decorate([
    ApiProperty({ description: 'Period start (inclusive UTC).', type: String, format: 'date-time' }),
    __metadata("design:type", String)
], BillingExportRunRowDTO.prototype, "periodStart", void 0);
__decorate([
    ApiProperty({ description: 'Period end (exclusive UTC).', type: String, format: 'date-time' }),
    __metadata("design:type", String)
], BillingExportRunRowDTO.prototype, "periodEnd", void 0);
__decorate([
    ApiProperty(moneyOpts),
    __metadata("design:type", String)
], BillingExportRunRowDTO.prototype, "totalCostCents", void 0);
__decorate([
    ApiProperty({ description: 'ISO-4217 currency code.', type: String, example: 'USD' }),
    __metadata("design:type", String)
], BillingExportRunRowDTO.prototype, "currency", void 0);
__decorate([
    ApiProperty({ description: 'Total event count.', type: Number }),
    __metadata("design:type", Number)
], BillingExportRunRowDTO.prototype, "eventCount", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Events to pay whose cost is not in the total, because their model has no price (BIGINT-safe string); absent from an older token-svc.', type: String }),
    __metadata("design:type", String)
], BillingExportRunRowDTO.prototype, "unknownCostEventCount", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Late usage of earlier months, which is in the total.', type: () => [BillingExportLateUsageDTO] }),
    __metadata("design:type", Array)
], BillingExportRunRowDTO.prototype, "lateUsage", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Usage that is not in the total; null for an older export, whose total has it.', type: () => [BillingExportNotBilledDTO], nullable: true }),
    __metadata("design:type", Object)
], BillingExportRunRowDTO.prototype, "notBilled", void 0);
__decorate([
    ApiProperty({ description: 'Delivery status.', enum: TokenBillingExportStatusENUM, enumName: 'TokenBillingExportStatusENUM' }),
    __metadata("design:type", String)
], BillingExportRunRowDTO.prototype, "status", void 0);
__decorate([
    ApiProperty({ description: 'Delivery attempts.', type: Number }),
    __metadata("design:type", Number)
], BillingExportRunRowDTO.prototype, "attempts", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Last delivery error.', type: String, nullable: true }),
    __metadata("design:type", Object)
], BillingExportRunRowDTO.prototype, "lastError", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Delivered-at ISO datetime.', type: String, format: 'date-time', nullable: true }),
    __metadata("design:type", Object)
], BillingExportRunRowDTO.prototype, "deliveredAt", void 0);
__decorate([
    ApiProperty({ description: 'sha256 of canonicalized payload.', type: String }),
    __metadata("design:type", String)
], BillingExportRunRowDTO.prototype, "payloadHash", void 0);
__decorate([
    ApiProperty({ description: 'Run created-at ISO datetime.', type: String, format: 'date-time' }),
    __metadata("design:type", String)
], BillingExportRunRowDTO.prototype, "createdAt", void 0);
