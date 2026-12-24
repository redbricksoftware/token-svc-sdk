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
import { IsArray, IsEmail, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength, } from 'class-validator';
import { IsPublicUrl } from '../validators/isPublicUrl.validator.js';
export class UpdateOrgWebhooksDTO {
    // DTO-SEC-002/SEC-007: these are org-admin-controlled outbound targets that
    // token-svc POSTs signed alert/billing payloads to. Every other admin-
    // supplied outbound URL in this package (12+ credential DTOs, Ollama, LDAP)
    // uses @IsPublicUrl to reject private/loopback/IMDS hosts at rest — plain
    // @IsUrl let an org admin point these at internal infrastructure.
    alertWebhookUrl;
    alertWebhookSecret;
    billingWebhookUrl;
    billingWebhookSecret;
    emailRecipients;
    billingExportDayOfMonth;
}
__decorate([
    ApiPropertyOptional({ description: 'Alert webhook URL (HTTPS, public host only). Null removes it.', example: 'https://hooks.example.com/alerts', type: String, nullable: true }),
    IsPublicUrl({ protocols: ['https'] }),
    IsOptional(),
    __metadata("design:type", Object)
], UpdateOrgWebhooksDTO.prototype, "alertWebhookUrl", void 0);
__decorate([
    ApiPropertyOptional({ description: 'HMAC-SHA256 secret for alert webhook (32–256 chars). Null removes it.', type: String, nullable: true, minLength: 32, maxLength: 256 }),
    IsString(),
    IsOptional(),
    MinLength(32),
    MaxLength(256),
    __metadata("design:type", Object)
], UpdateOrgWebhooksDTO.prototype, "alertWebhookSecret", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Billing-export webhook URL (HTTPS, public host only). Null removes it.', example: 'https://hooks.example.com/billing', type: String, nullable: true }),
    IsPublicUrl({ protocols: ['https'] }),
    IsOptional(),
    __metadata("design:type", Object)
], UpdateOrgWebhooksDTO.prototype, "billingWebhookUrl", void 0);
__decorate([
    ApiPropertyOptional({ description: 'HMAC-SHA256 secret for billing webhook (32–256 chars). Null removes it.', type: String, nullable: true, minLength: 32, maxLength: 256 }),
    IsString(),
    IsOptional(),
    MinLength(32),
    MaxLength(256),
    __metadata("design:type", Object)
], UpdateOrgWebhooksDTO.prototype, "billingWebhookSecret", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Recipients for cap alerts and billing-export emails.', type: [String], example: ['ops@acme.com'] }),
    IsArray(),
    IsOptional(),
    IsEmail({}, { each: true }),
    __metadata("design:type", Array)
], UpdateOrgWebhooksDTO.prototype, "emailRecipients", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Day of month for the monthly billing export (1-28).', example: 1, type: Number, minimum: 1, maximum: 28 }),
    IsInt(),
    IsOptional(),
    Min(1),
    Max(28),
    __metadata("design:type", Number)
], UpdateOrgWebhooksDTO.prototype, "billingExportDayOfMonth", void 0);
export class OrgWebhooksDTO {
    orgId;
    alertWebhookUrl;
    alertWebhookConfigured;
    billingWebhookUrl;
    billingWebhookConfigured;
    emailRecipients;
    billingExportDayOfMonth;
}
__decorate([
    ApiProperty({ description: 'Owning org id.', type: String, format: 'uuid' }),
    __metadata("design:type", String)
], OrgWebhooksDTO.prototype, "orgId", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Alert webhook URL.', type: String, nullable: true }),
    __metadata("design:type", Object)
], OrgWebhooksDTO.prototype, "alertWebhookUrl", void 0);
__decorate([
    ApiProperty({ description: 'True when an alert-webhook secret has been set (the secret itself is never returned).', type: Boolean }),
    __metadata("design:type", Boolean)
], OrgWebhooksDTO.prototype, "alertWebhookConfigured", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Billing-export webhook URL.', type: String, nullable: true }),
    __metadata("design:type", Object)
], OrgWebhooksDTO.prototype, "billingWebhookUrl", void 0);
__decorate([
    ApiProperty({ description: 'True when a billing-webhook secret has been set.', type: Boolean }),
    __metadata("design:type", Boolean)
], OrgWebhooksDTO.prototype, "billingWebhookConfigured", void 0);
__decorate([
    ApiProperty({ description: 'Recipients for cap alerts and billing-export emails.', type: [String], example: ['ops@acme.com'] }),
    __metadata("design:type", Array)
], OrgWebhooksDTO.prototype, "emailRecipients", void 0);
__decorate([
    ApiProperty({ description: 'Day of month for the monthly billing export.', example: 1, type: Number }),
    __metadata("design:type", Number)
], OrgWebhooksDTO.prototype, "billingExportDayOfMonth", void 0);
