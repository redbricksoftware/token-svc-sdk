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
import { IsArray, IsBoolean, IsEmail, IsInt, IsOptional, IsString, Length, Matches, Max, Min, } from 'class-validator';
export class CreateOrgDTO {
    name;
    emailRecipients;
    currency;
}
__decorate([
    ApiProperty({ description: 'Display name for the organization.', example: 'Acme', type: String, minLength: 1, maxLength: 200 }),
    IsString(),
    Length(1, 200),
    __metadata("design:type", String)
], CreateOrgDTO.prototype, "name", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Recipients for cap alerts and billing-export emails.', type: [String], example: ['ops@acme.com'] }),
    IsArray(),
    IsOptional(),
    IsEmail({}, { each: true }),
    __metadata("design:type", Array)
], CreateOrgDTO.prototype, "emailRecipients", void 0);
__decorate([
    ApiPropertyOptional({ description: 'ISO-4217 currency code; defaults to USD when omitted.', example: 'USD', type: String }),
    IsString(),
    IsOptional(),
    Length(3, 3),
    Matches(/^[A-Z]{3}$/),
    __metadata("design:type", String)
], CreateOrgDTO.prototype, "currency", void 0);
export class UpdateOrgDTO {
    name;
    emailRecipients;
    currency;
    isActive;
    billingExportDayOfMonth;
}
__decorate([
    ApiPropertyOptional({ description: 'New display name.', example: 'Acme Inc.', type: String, minLength: 1, maxLength: 200 }),
    IsString(),
    IsOptional(),
    Length(1, 200),
    __metadata("design:type", String)
], UpdateOrgDTO.prototype, "name", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Recipients for cap alerts and billing-export emails.', type: [String], example: ['ops@acme.com'] }),
    IsArray(),
    IsOptional(),
    IsEmail({}, { each: true }),
    __metadata("design:type", Array)
], UpdateOrgDTO.prototype, "emailRecipients", void 0);
__decorate([
    ApiPropertyOptional({ description: 'ISO-4217 currency code.', example: 'USD', type: String }),
    IsString(),
    IsOptional(),
    Length(3, 3),
    Matches(/^[A-Z]{3}$/),
    __metadata("design:type", String)
], UpdateOrgDTO.prototype, "currency", void 0);
__decorate([
    ApiPropertyOptional({ description: 'When false, all usage POSTs are rejected with 403.', example: true, type: Boolean }),
    IsBoolean(),
    IsOptional(),
    __metadata("design:type", Boolean)
], UpdateOrgDTO.prototype, "isActive", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Day of month for the monthly billing export (1-28).', example: 1, type: Number, minimum: 1, maximum: 28 }),
    IsInt(),
    IsOptional(),
    Min(1),
    Max(28),
    __metadata("design:type", Number)
], UpdateOrgDTO.prototype, "billingExportDayOfMonth", void 0);
export class OrgRowDTO {
    id;
    name;
    emailRecipients;
    currency;
    isActive;
    billingExportDayOfMonth;
    createdAt;
    updatedAt;
}
__decorate([
    ApiProperty({ description: 'Organization id.', type: String, format: 'uuid', example: '11111111-2222-3333-4444-555555555555' }),
    __metadata("design:type", String)
], OrgRowDTO.prototype, "id", void 0);
__decorate([
    ApiProperty({ description: 'Display name.', example: 'Acme', type: String }),
    __metadata("design:type", String)
], OrgRowDTO.prototype, "name", void 0);
__decorate([
    ApiProperty({ description: 'Recipients for cap alerts and billing-export emails.', type: [String], example: ['ops@acme.com'] }),
    __metadata("design:type", Array)
], OrgRowDTO.prototype, "emailRecipients", void 0);
__decorate([
    ApiProperty({ description: 'ISO-4217 currency code.', example: 'USD', type: String }),
    __metadata("design:type", String)
], OrgRowDTO.prototype, "currency", void 0);
__decorate([
    ApiProperty({ description: 'When false, all usage POSTs are rejected.', example: true, type: Boolean }),
    __metadata("design:type", Boolean)
], OrgRowDTO.prototype, "isActive", void 0);
__decorate([
    ApiProperty({ description: 'Day of month for the monthly billing export.', example: 1, type: Number }),
    __metadata("design:type", Number)
], OrgRowDTO.prototype, "billingExportDayOfMonth", void 0);
__decorate([
    ApiProperty({ description: 'Created-at ISO datetime.', example: '2026-05-09T00:00:00.000Z', type: String, format: 'date-time' }),
    __metadata("design:type", String)
], OrgRowDTO.prototype, "createdAt", void 0);
__decorate([
    ApiProperty({ description: 'Updated-at ISO datetime.', example: '2026-05-09T00:00:00.000Z', type: String, format: 'date-time' }),
    __metadata("design:type", String)
], OrgRowDTO.prototype, "updatedAt", void 0);
