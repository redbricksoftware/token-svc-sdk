var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { ApiProperty } from '@nestjs/swagger';
import { BillingModeENUM } from '../enums/billingMode.enum.js';
import { CreditOverageStatusENUM } from '../enums/creditOverageStatus.enum.js';
/**
 * A postpaid true-up row. D's `PeriodCloseService.closePeriod`
 * writes these PENDING (idempotently, via ON CONFLICT (orgId, periodKey));
 * Workstream C's Stripe invoicing reads PENDING rows and stamps them INVOICED
 * with a `stripeInvoiceLineRef`.
 */
export class CreditOverageDTO {
    id;
    orgId;
    periodKey;
    periodStart;
    periodEnd;
    overageCredits;
    billingMode;
    status;
    stripeInvoiceLineRef;
}
__decorate([
    ApiProperty(),
    __metadata("design:type", String)
], CreditOverageDTO.prototype, "id", void 0);
__decorate([
    ApiProperty(),
    __metadata("design:type", String)
], CreditOverageDTO.prototype, "orgId", void 0);
__decorate([
    ApiProperty(),
    __metadata("design:type", String)
], CreditOverageDTO.prototype, "periodKey", void 0);
__decorate([
    ApiProperty(),
    __metadata("design:type", Date)
], CreditOverageDTO.prototype, "periodStart", void 0);
__decorate([
    ApiProperty(),
    __metadata("design:type", Date)
], CreditOverageDTO.prototype, "periodEnd", void 0);
__decorate([
    ApiProperty({ type: String }),
    __metadata("design:type", String)
], CreditOverageDTO.prototype, "overageCredits", void 0);
__decorate([
    ApiProperty({ enum: BillingModeENUM, enumName: 'BillingModeENUM' }),
    __metadata("design:type", String)
], CreditOverageDTO.prototype, "billingMode", void 0);
__decorate([
    ApiProperty({ enum: CreditOverageStatusENUM, enumName: 'CreditOverageStatusENUM' }),
    __metadata("design:type", String)
], CreditOverageDTO.prototype, "status", void 0);
__decorate([
    ApiProperty({ type: String, nullable: true }),
    __metadata("design:type", Object)
], CreditOverageDTO.prototype, "stripeInvoiceLineRef", void 0);
