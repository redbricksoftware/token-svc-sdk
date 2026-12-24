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
import { IsArray, IsEnum, IsInt, IsNumberString, IsOptional, Max, Min, ValidateIf } from 'class-validator';
import { BillingModeENUM } from '../enums/billingMode.enum.js';
import { CreditBillingPeriodENUM } from '../enums/creditBillingPeriod.enum.js';
/**
 * GET response for an org's effective credit policy (`CreditPolicyService.getForOrg` —
 * returns the built-in default shape when no `org_credit_policy` row exists yet).
 */
export class CreditPolicyDTO {
    orgId;
    billingMode;
    billingPeriod;
    allotmentCredits;
    overageCapCredits;
    rolloverPercent;
    thresholdPercents;
    negotiatedOverageRateMicroCents;
    // velocity caps. Optional rather than required-nullable so a
    // consumer pinned to an older shared-dto keeps typechecking while the
    // release rolls out. null = no cap for that window.
    dailyCutoffCredits;
    weeklyCutoffCredits;
    dailyWarningCredits;
    weeklyWarningCredits;
}
__decorate([
    ApiProperty(),
    __metadata("design:type", String)
], CreditPolicyDTO.prototype, "orgId", void 0);
__decorate([
    ApiProperty({ enum: BillingModeENUM, enumName: 'BillingModeENUM' }),
    __metadata("design:type", String)
], CreditPolicyDTO.prototype, "billingMode", void 0);
__decorate([
    ApiProperty({ enum: CreditBillingPeriodENUM, enumName: 'CreditBillingPeriodENUM' }),
    __metadata("design:type", String)
], CreditPolicyDTO.prototype, "billingPeriod", void 0);
__decorate([
    ApiProperty({ type: String }),
    __metadata("design:type", String)
], CreditPolicyDTO.prototype, "allotmentCredits", void 0);
__decorate([
    ApiProperty({ type: String, nullable: true }),
    __metadata("design:type", Object)
], CreditPolicyDTO.prototype, "overageCapCredits", void 0);
__decorate([
    ApiProperty({ type: Number }),
    __metadata("design:type", Number)
], CreditPolicyDTO.prototype, "rolloverPercent", void 0);
__decorate([
    ApiProperty({ type: [Number] }),
    __metadata("design:type", Array)
], CreditPolicyDTO.prototype, "thresholdPercents", void 0);
__decorate([
    ApiProperty({ type: String, nullable: true }),
    __metadata("design:type", Object)
], CreditPolicyDTO.prototype, "negotiatedOverageRateMicroCents", void 0);
__decorate([
    ApiPropertyOptional({ type: String, nullable: true, description: 'Max credits spendable within one UTC calendar day; null = uncapped.' }),
    __metadata("design:type", Object)
], CreditPolicyDTO.prototype, "dailyCutoffCredits", void 0);
__decorate([
    ApiPropertyOptional({ type: String, nullable: true, description: 'Max credits spendable within one ISO week (Mon 00:00 UTC); null = uncapped.' }),
    __metadata("design:type", Object)
], CreditPolicyDTO.prototype, "weeklyCutoffCredits", void 0);
__decorate([
    ApiPropertyOptional({ type: String, nullable: true, description: 'Advisory daily notification threshold in credits; never blocks.' }),
    __metadata("design:type", Object)
], CreditPolicyDTO.prototype, "dailyWarningCredits", void 0);
__decorate([
    ApiPropertyOptional({ type: String, nullable: true, description: 'Advisory weekly notification threshold in credits; never blocks.' }),
    __metadata("design:type", Object)
], CreditPolicyDTO.prototype, "weeklyWarningCredits", void 0);
/**
 * Optional, but unlike `@IsOptional()` an explicit null is validated (and so
 * rejected): these fields are NOT NULL in token-svc, where a null is a 500.
 */
const OmittableNotNull = () => ValidateIf((_object, value) => value !== undefined);
/**
 * PATCH body for `CreditPolicyService.upsert` — a partial merge onto the
 * existing (or default) policy row. Host proxy layers may enforce a field split
 * between admin-only billing terms and org-level notification/velocity fields.
 */
export class UpdateCreditPolicyDTO {
    // PLATFORM_ADMIN-only fields (enforced by the svc proxy layer — Task 9):
    billingMode;
    billingPeriod;
    allotmentCredits;
    overageCapCredits;
    rolloverPercent;
    negotiatedOverageRateMicroCents;
    // ORG_BUDGET_MANAGE fields:
    thresholdPercents;
    // velocity caps. Deliberately NOT billing terms: they are the
    // org-facing replacement for the retiring cents cutoffs, so the svc proxy's
    // PLATFORM_ONLY_CREDIT_POLICY_FIELDS split must keep them on the
    // ORG_BUDGET_MANAGE side, and token-svc's updatePolicy 422 guard must keep
    // them out of its BILLING_TERMS_FIELDS set. `no_symbols` rejects a leading
    // '-': a negative cap has no meaning. null clears the cap.
    dailyCutoffCredits;
    weeklyCutoffCredits;
    dailyWarningCredits;
    weeklyWarningCredits;
}
__decorate([
    ApiPropertyOptional({ enum: BillingModeENUM }),
    OmittableNotNull(),
    IsEnum(BillingModeENUM),
    __metadata("design:type", String)
], UpdateCreditPolicyDTO.prototype, "billingMode", void 0);
__decorate([
    ApiPropertyOptional({ enum: CreditBillingPeriodENUM }),
    OmittableNotNull(),
    IsEnum(CreditBillingPeriodENUM),
    __metadata("design:type", String)
], UpdateCreditPolicyDTO.prototype, "billingPeriod", void 0);
__decorate([
    ApiPropertyOptional({ type: String }),
    OmittableNotNull(),
    IsNumberString({ no_symbols: true }),
    __metadata("design:type", String)
], UpdateCreditPolicyDTO.prototype, "allotmentCredits", void 0);
__decorate([
    ApiPropertyOptional({ type: String, nullable: true }),
    IsOptional(),
    IsNumberString({ no_symbols: true }),
    __metadata("design:type", Object)
], UpdateCreditPolicyDTO.prototype, "overageCapCredits", void 0);
__decorate([
    ApiPropertyOptional({ type: Number }),
    OmittableNotNull(),
    IsInt(),
    Min(0),
    Max(100),
    __metadata("design:type", Number)
], UpdateCreditPolicyDTO.prototype, "rolloverPercent", void 0);
__decorate([
    ApiPropertyOptional({ type: String, nullable: true }),
    IsOptional(),
    IsNumberString({ no_symbols: true }),
    __metadata("design:type", Object)
], UpdateCreditPolicyDTO.prototype, "negotiatedOverageRateMicroCents", void 0);
__decorate([
    ApiPropertyOptional({ type: [Number] }),
    OmittableNotNull(),
    IsArray(),
    IsInt({ each: true }),
    Min(1, { each: true }),
    Max(99, { each: true }),
    __metadata("design:type", Array)
], UpdateCreditPolicyDTO.prototype, "thresholdPercents", void 0);
__decorate([
    ApiPropertyOptional({ type: String, nullable: true }),
    IsOptional(),
    IsNumberString({ no_symbols: true }),
    __metadata("design:type", Object)
], UpdateCreditPolicyDTO.prototype, "dailyCutoffCredits", void 0);
__decorate([
    ApiPropertyOptional({ type: String, nullable: true }),
    IsOptional(),
    IsNumberString({ no_symbols: true }),
    __metadata("design:type", Object)
], UpdateCreditPolicyDTO.prototype, "weeklyCutoffCredits", void 0);
__decorate([
    ApiPropertyOptional({ type: String, nullable: true }),
    IsOptional(),
    IsNumberString({ no_symbols: true }),
    __metadata("design:type", Object)
], UpdateCreditPolicyDTO.prototype, "dailyWarningCredits", void 0);
__decorate([
    ApiPropertyOptional({ type: String, nullable: true }),
    IsOptional(),
    IsNumberString({ no_symbols: true }),
    __metadata("design:type", Object)
], UpdateCreditPolicyDTO.prototype, "weeklyWarningCredits", void 0);
