import { PostUsageDTO } from './usageEvent.dto.js';
/**
 * Admin-scoped usage event payload. Used by backend services that authenticate
 * with an admin API key and specify the target organization in the body.
 */
export declare class PostAdminUsageDTO extends PostUsageDTO {
    orgId: string;
    billable?: boolean;
    waivedReason?: string;
}
