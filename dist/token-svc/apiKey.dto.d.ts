import { TokenApiKeyScopeENUM } from '../enums/tokenApiKeyScope.enum.js';
export declare class CreateOrgApiKeyDTO {
    name: string;
}
export declare class OrgApiKeyIssuedDTO {
    id: string;
    keyPrefix: string;
    plaintext: string;
    name: string;
    scope: TokenApiKeyScopeENUM;
    createdAt: string;
}
export declare class ApiKeyRowDTO {
    id: string;
    orgId: string | null;
    name: string;
    keyPrefix: string;
    scope: TokenApiKeyScopeENUM;
    lastUsedAt: string | null;
    revokedAt: string | null;
    createdAt: string;
}
