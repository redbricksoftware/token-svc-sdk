export declare class UpdateOrgBudgetConfigDTO {
    yearlyWarningCents: string;
    yearlyCutoffCents: string;
    monthlyWarningCents?: string | null;
    monthlyCutoffCents?: string | null;
    weeklyWarningCents?: string | null;
    weeklyCutoffCents?: string | null;
    dailyWarningCents?: string | null;
    dailyCutoffCents?: string | null;
}
export declare class OrgBudgetConfigDTO {
    orgId: string;
    yearlyWarningCents: string;
    yearlyCutoffCents: string;
    monthlyWarningCents: string | null;
    monthlyCutoffCents: string | null;
    weeklyWarningCents: string | null;
    weeklyCutoffCents: string | null;
    dailyWarningCents: string | null;
    dailyCutoffCents: string | null;
    currency: string;
}
