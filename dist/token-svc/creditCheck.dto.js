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
import { IsNumberString, IsOptional, Matches } from 'class-validator';
import { BillingModeENUM } from '../enums/billingMode.enum.js';
import { CreditCapWindowENUM } from '../enums/creditCapWindow.enum.js';
import { TokenBudgetBlockerENUM } from '../enums/tokenBudgetBlocker.enum.js';
/**
 * Credit-denominated verdict.
 * All bigint quantities are stringified at the response boundary, mirroring
 * `CreditBalanceDTO` (../credit/creditBalance.dto.ts). `remainingCredits` may
 * be a negative string once postpaid spend runs into the overage cap.
 */
export class CreditVerdictDTO {
    configured;
    canProceed;
    blockedBy;
    // Which spend window actually bound the refusal, so the UI and callers can
    // explain why instead of showing a generic "out of credits" message. Set only
    // when blockedBy === CREDITS. Optional so consumers pinned to an older
    // shared-dto keep typechecking while the release rolls out.
    boundWindow;
    billingMode;
    allotmentCredits;
    grantedCredits;
    spentCredits;
    // Unlike the other bigint-string fields here, this one is signed: postpaid
    // spend running into the overage cap makes it genuinely negative (e.g.
    // allotment 100 / spend 110 -> "-10" with canProceed still true). Plain
    // IsNumberString({ no_symbols: true }) compiles to /^[0-9]+$/ and would
    // reject that leading '-', so this field alone uses an explicit signed
    // pattern.
    remainingCredits;
    overageCapCredits;
    effectiveLimitCredits;
}
__decorate([
    ApiProperty({ description: 'True when the org has an org_credit_policy row or any live grant; false means nothing to enforce.', type: Boolean }),
    __metadata("design:type", Boolean)
], CreditVerdictDTO.prototype, "configured", void 0);
__decorate([
    ApiProperty({ description: 'True when spentCredits is under effectiveLimitCredits for the current billing period.', type: Boolean }),
    __metadata("design:type", Boolean)
], CreditVerdictDTO.prototype, "canProceed", void 0);
__decorate([
    ApiProperty({ enum: TokenBudgetBlockerENUM, enumName: 'TokenBudgetBlockerENUM', nullable: true, description: 'CREDITS when over the credit limit; null otherwise.' }),
    __metadata("design:type", Object)
], CreditVerdictDTO.prototype, "blockedBy", void 0);
__decorate([
    ApiPropertyOptional({ enum: CreditCapWindowENUM, enumName: 'CreditCapWindowENUM', nullable: true, description: 'DAY/WEEK when a velocity cap bound the refusal, PERIOD when the billing-period credit limit did; null when not credit-blocked.' }),
    __metadata("design:type", Object)
], CreditVerdictDTO.prototype, "boundWindow", void 0);
__decorate([
    ApiProperty({ enum: BillingModeENUM, enumName: 'BillingModeENUM' }),
    __metadata("design:type", String)
], CreditVerdictDTO.prototype, "billingMode", void 0);
__decorate([
    ApiProperty({ description: 'Configured allotment for the current period, BIGINT-safe stringified.', example: '1000' }),
    IsNumberString({ no_symbols: true }),
    __metadata("design:type", String)
], CreditVerdictDTO.prototype, "allotmentCredits", void 0);
__decorate([
    ApiProperty({ description: 'Live-grant sum (allotment + rollover + non-expiring top-ups, expired excluded), BIGINT-safe stringified.', example: '1000' }),
    IsNumberString({ no_symbols: true }),
    __metadata("design:type", String)
], CreditVerdictDTO.prototype, "grantedCredits", void 0);
__decorate([
    ApiProperty({ description: 'Spent this billing period (whole credits, floored in the client’s favor), BIGINT-safe stringified.', example: '250' }),
    IsNumberString({ no_symbols: true }),
    __metadata("design:type", String)
], CreditVerdictDTO.prototype, "spentCredits", void 0);
__decorate([
    ApiProperty({ description: 'grantedCredits − spentCredits; may be negative once postpaid overage is in use, BIGINT-safe stringified.', example: '750' }),
    Matches(/^-?\d+$/),
    __metadata("design:type", String)
], CreditVerdictDTO.prototype, "remainingCredits", void 0);
__decorate([
    ApiProperty({ description: 'Postpaid overage cap (whole credits), BIGINT-safe stringified; null for prepaid or when unset.', type: String, nullable: true, example: '200' }),
    IsOptional(),
    IsNumberString({ no_symbols: true }),
    __metadata("design:type", Object)
], CreditVerdictDTO.prototype, "overageCapCredits", void 0);
__decorate([
    ApiProperty({ description: 'grantedCredits + overage cap (prepaid: equals grantedCredits), BIGINT-safe stringified.', example: '1200' }),
    IsNumberString({ no_symbols: true }),
    __metadata("design:type", String)
], CreditVerdictDTO.prototype, "effectiveLimitCredits", void 0);
