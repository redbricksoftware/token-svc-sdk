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
import { IsString, Length } from 'class-validator';
import { TokenApiKeyScopeENUM } from '../enums/tokenApiKeyScope.enum.js';
export class CreateOrgApiKeyDTO {
    name;
}
__decorate([
    ApiProperty({ description: 'Human-friendly key label.', example: 'primary', type: String, minLength: 1, maxLength: 200 }),
    IsString(),
    Length(1, 200),
    __metadata("design:type", String)
], CreateOrgApiKeyDTO.prototype, "name", void 0);
export class OrgApiKeyIssuedDTO {
    id;
    keyPrefix;
    plaintext;
    name;
    scope;
    createdAt;
}
__decorate([
    ApiProperty({ description: 'Key id.', type: String, format: 'uuid' }),
    __metadata("design:type", String)
], OrgApiKeyIssuedDTO.prototype, "id", void 0);
__decorate([
    ApiProperty({ description: 'First 12 chars of plaintext (also stored).', example: 'tok_live_AB', type: String }),
    __metadata("design:type", String)
], OrgApiKeyIssuedDTO.prototype, "keyPrefix", void 0);
__decorate([
    ApiProperty({ description: 'FULL plaintext key. Returned exactly once at creation; never stored.', example: 'tok_live_ABCDEFGHIJKLMNOPQRSTUVWXYZ012345', type: String }),
    __metadata("design:type", String)
], OrgApiKeyIssuedDTO.prototype, "plaintext", void 0);
__decorate([
    ApiProperty({ description: 'Display name.', example: 'primary', type: String }),
    __metadata("design:type", String)
], OrgApiKeyIssuedDTO.prototype, "name", void 0);
__decorate([
    ApiProperty({ description: 'Key scope.', enum: TokenApiKeyScopeENUM, enumName: 'TokenApiKeyScopeENUM' }),
    __metadata("design:type", String)
], OrgApiKeyIssuedDTO.prototype, "scope", void 0);
__decorate([
    ApiProperty({ description: 'Created-at ISO datetime.', type: String, format: 'date-time' }),
    __metadata("design:type", String)
], OrgApiKeyIssuedDTO.prototype, "createdAt", void 0);
export class ApiKeyRowDTO {
    id;
    orgId;
    name;
    keyPrefix;
    scope;
    lastUsedAt;
    revokedAt;
    createdAt;
}
__decorate([
    ApiProperty({ description: 'Key id.', type: String, format: 'uuid' }),
    __metadata("design:type", String)
], ApiKeyRowDTO.prototype, "id", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Owning org id; null for admin keys.', type: String, format: 'uuid', nullable: true }),
    __metadata("design:type", Object)
], ApiKeyRowDTO.prototype, "orgId", void 0);
__decorate([
    ApiProperty({ description: 'Human-friendly key label.', example: 'primary', type: String }),
    __metadata("design:type", String)
], ApiKeyRowDTO.prototype, "name", void 0);
__decorate([
    ApiProperty({ description: 'First 12 chars of the plaintext key.', example: 'tok_live_AB', type: String }),
    __metadata("design:type", String)
], ApiKeyRowDTO.prototype, "keyPrefix", void 0);
__decorate([
    ApiProperty({ description: 'Key scope.', enum: TokenApiKeyScopeENUM, enumName: 'TokenApiKeyScopeENUM' }),
    __metadata("design:type", String)
], ApiKeyRowDTO.prototype, "scope", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Last time the key authenticated a request.', type: String, format: 'date-time', nullable: true }),
    __metadata("design:type", Object)
], ApiKeyRowDTO.prototype, "lastUsedAt", void 0);
__decorate([
    ApiPropertyOptional({ description: 'Revocation timestamp; null if active.', type: String, format: 'date-time', nullable: true }),
    __metadata("design:type", Object)
], ApiKeyRowDTO.prototype, "revokedAt", void 0);
__decorate([
    ApiProperty({ description: 'Created-at ISO datetime.', type: String, format: 'date-time' }),
    __metadata("design:type", String)
], ApiKeyRowDTO.prototype, "createdAt", void 0);
