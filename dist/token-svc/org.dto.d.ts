export declare class CreateOrgDTO {
    name: string;
    emailRecipients?: string[];
    currency?: string;
}
export declare class UpdateOrgDTO {
    name?: string;
    emailRecipients?: string[];
    currency?: string;
    isActive?: boolean;
    billingExportDayOfMonth?: number;
}
export declare class OrgRowDTO {
    id: string;
    name: string;
    emailRecipients: string[];
    currency: string;
    isActive: boolean;
    billingExportDayOfMonth: number;
    createdAt: string;
    updatedAt: string;
}
