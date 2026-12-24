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
import { IsBoolean, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { PostUsageDTO } from './usageEvent.dto.js';
/**
 * Admin-scoped usage event payload. Used by backend services that authenticate
 * with an admin API key and specify the target organization in the body.
 */
export class PostAdminUsageDTO extends PostUsageDTO {
    orgId;
    billable;
    waivedReason;
}
__decorate([
    ApiProperty({
        description: 'Target organization id; required because admin auth has no implicit org.',
        type: String,
        format: 'uuid',
    }),
    IsUUID(),
    __metadata("design:type", String)
], PostAdminUsageDTO.prototype, "orgId", void 0);
__decorate([
    ApiPropertyOptional({
        description: 'When false, usage cost is still recorded for visibility but no credits are charged.',
        type: Boolean,
        default: true,
    }),
    IsOptional(),
    IsBoolean(),
    __metadata("design:type", Boolean)
], PostAdminUsageDTO.prototype, "billable", void 0);
__decorate([
    ApiPropertyOptional({
        description: 'Optional classification explaining why a usage event was waived (e.g. "BYO", "INTERNAL", "TRIAL").',
        type: String,
        maxLength: 32,
    }),
    IsOptional(),
    IsString(),
    MaxLength(32),
    __metadata("design:type", String)
], PostAdminUsageDTO.prototype, "waivedReason", void 0);
