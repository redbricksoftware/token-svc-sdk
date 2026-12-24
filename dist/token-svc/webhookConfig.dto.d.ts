export declare class UpdateOrgWebhooksDTO {
    alertWebhookUrl?: string | null;
    alertWebhookSecret?: string | null;
    billingWebhookUrl?: string | null;
    billingWebhookSecret?: string | null;
    emailRecipients?: string[];
    billingExportDayOfMonth?: number;
}
export declare class OrgWebhooksDTO {
    orgId: string;
    alertWebhookUrl: string | null;
    alertWebhookConfigured: boolean;
    billingWebhookUrl: string | null;
    billingWebhookConfigured: boolean;
    emailRecipients: string[];
    billingExportDayOfMonth: number;
}
