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
import { IsNumberString, IsOptional, IsString, Length, Matches, } from 'class-validator';
const moneyOpts = { description: 'Money amount in integer cents (BIGINT-safe string).', type: String, example: '10000000' };
const integerCentsMsg = { message: 'must be a whole-number string (digits only, e.g. "10000000")' };
export class UpdateOrgBudgetConfigDTO {
    yearlyWarningCents;
    yearlyCutoffCents;
    monthlyWarningCents;
    monthlyCutoffCents;
    weeklyWarningCents;
    weeklyCutoffCents;
    dailyWarningCents;
    dailyCutoffCents;
}
__decorate([
    ApiProperty(moneyOpts),
    IsNumberString({ no_symbols: true }),
    Matches(/^\d+$/, integerCentsMsg),
    __metadata("design:type", String)
], UpdateOrgBudgetConfigDTO.prototype, "yearlyWarningCents", void 0);
__decorate([
    ApiProperty(moneyOpts),
    IsNumberString({ no_symbols: true }),
    Matches(/^\d+$/, integerCentsMsg),
    __metadata("design:type", String)
], UpdateOrgBudgetConfigDTO.prototype, "yearlyCutoffCents", void 0);
__decorate([
    ApiPropertyOptional(moneyOpts),
    IsOptional(),
    IsNumberString({ no_symbols: true }),
    Matches(/^\d+$/, integerCentsMsg),
    __metadata("design:type", Object)
], UpdateOrgBudgetConfigDTO.prototype, "monthlyWarningCents", void 0);
__decorate([
    ApiPropertyOptional(moneyOpts),
    IsOptional(),
    IsNumberString({ no_symbols: true }),
    Matches(/^\d+$/, integerCentsMsg),
    __metadata("design:type", Object)
], UpdateOrgBudgetConfigDTO.prototype, "monthlyCutoffCents", void 0);
__decorate([
    ApiPropertyOptional(moneyOpts),
    IsOptional(),
    IsNumberString({ no_symbols: true }),
    Matches(/^\d+$/, integerCentsMsg),
    __metadata("design:type", Object)
], UpdateOrgBudgetConfigDTO.prototype, "weeklyWarningCents", void 0);
__decorate([
    ApiPropertyOptional(moneyOpts),
    IsOptional(),
    IsNumberString({ no_symbols: true }),
    Matches(/^\d+$/, integerCentsMsg),
    __metadata("design:type", Object)
], UpdateOrgBudgetConfigDTO.prototype, "weeklyCutoffCents", void 0);
__decorate([
    ApiPropertyOptional(moneyOpts),
    IsOptional(),
    IsNumberString({ no_symbols: true }),
    Matches(/^\d+$/, integerCentsMsg),
    __metadata("design:type", Object)
], UpdateOrgBudgetConfigDTO.prototype, "dailyWarningCents", void 0);
__decorate([
    ApiPropertyOptional(moneyOpts),
    IsOptional(),
    IsNumberString({ no_symbols: true }),
    Matches(/^\d+$/, integerCentsMsg),
    __metadata("design:type", Object)
], UpdateOrgBudgetConfigDTO.prototype, "dailyCutoffCents", void 0);
export class OrgBudgetConfigDTO {
    orgId;
    yearlyWarningCents;
    yearlyCutoffCents;
    monthlyWarningCents;
    monthlyCutoffCents;
    weeklyWarningCents;
    weeklyCutoffCents;
    dailyWarningCents;
    dailyCutoffCents;
    currency;
}
__decorate([
    ApiProperty({ description: 'Owning organization id.', type: String, format: 'uuid' }),
    __metadata("design:type", String)
], OrgBudgetConfigDTO.prototype, "orgId", void 0);
__decorate([
    ApiProperty(moneyOpts),
    __metadata("design:type", String)
], OrgBudgetConfigDTO.prototype, "yearlyWarningCents", void 0);
__decorate([
    ApiProperty(moneyOpts),
    __metadata("design:type", String)
], OrgBudgetConfigDTO.prototype, "yearlyCutoffCents", void 0);
__decorate([
    ApiPropertyOptional(moneyOpts),
    __metadata("design:type", Object)
], OrgBudgetConfigDTO.prototype, "monthlyWarningCents", void 0);
__decorate([
    ApiPropertyOptional(moneyOpts),
    __metadata("design:type", Object)
], OrgBudgetConfigDTO.prototype, "monthlyCutoffCents", void 0);
__decorate([
    ApiPropertyOptional(moneyOpts),
    __metadata("design:type", Object)
], OrgBudgetConfigDTO.prototype, "weeklyWarningCents", void 0);
__decorate([
    ApiPropertyOptional(moneyOpts),
    __metadata("design:type", Object)
], OrgBudgetConfigDTO.prototype, "weeklyCutoffCents", void 0);
__decorate([
    ApiPropertyOptional(moneyOpts),
    __metadata("design:type", Object)
], OrgBudgetConfigDTO.prototype, "dailyWarningCents", void 0);
__decorate([
    ApiPropertyOptional(moneyOpts),
    __metadata("design:type", Object)
], OrgBudgetConfigDTO.prototype, "dailyCutoffCents", void 0);
__decorate([
    ApiProperty({ description: 'ISO-4217 currency code copied from the org.', example: 'USD', type: String }),
    IsString(),
    Length(3, 3),
    Matches(/^[A-Z]{3}$/),
    __metadata("design:type", String)
], OrgBudgetConfigDTO.prototype, "currency", void 0);
