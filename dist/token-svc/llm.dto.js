var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { OmitType, PartialType, ApiProperty } from '@nestjs/swagger';
import { IsString, Length, Matches } from 'class-validator';
export class CreateLlmDTO {
    slug;
    displayName;
}
__decorate([
    ApiProperty({ description: 'Vendor slug.', example: 'anthropic', type: String, minLength: 1, maxLength: 100 }),
    IsString(),
    Length(1, 100),
    Matches(/^[a-z0-9-]+$/),
    __metadata("design:type", String)
], CreateLlmDTO.prototype, "slug", void 0);
__decorate([
    ApiProperty({ description: 'Display name.', example: 'Anthropic', type: String, minLength: 1, maxLength: 200 }),
    IsString(),
    Length(1, 200),
    __metadata("design:type", String)
], CreateLlmDTO.prototype, "displayName", void 0);
/**
 * Patch DTO for an existing LLM. The slug is the identity key and cannot
 * be changed after creation.
 */
export class UpdateLlmDTO extends PartialType(OmitType(CreateLlmDTO, ['slug'])) {
}
export class LlmRowDTO {
    id;
    slug;
    displayName;
}
__decorate([
    ApiProperty({ description: 'LLM id.', type: String, format: 'uuid' }),
    __metadata("design:type", String)
], LlmRowDTO.prototype, "id", void 0);
__decorate([
    ApiProperty({ description: 'Vendor slug.', example: 'anthropic', type: String }),
    __metadata("design:type", String)
], LlmRowDTO.prototype, "slug", void 0);
__decorate([
    ApiProperty({ description: 'Display name.', example: 'Anthropic', type: String }),
    __metadata("design:type", String)
], LlmRowDTO.prototype, "displayName", void 0);
