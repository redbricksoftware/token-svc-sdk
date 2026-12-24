import { BillingModeENUM } from '../enums/billingMode.enum.js';
import { CreditBillingPeriodENUM } from '../enums/creditBillingPeriod.enum.js';
/**
 * GET response for an org's effective credit policy (`CreditPolicyService.getForOrg` —
 * returns the built-in default shape when no `org_credit_policy` row exists yet).
 */
export declare class CreditPolicyDTO {
    orgId: string;
    billingMode: BillingModeENUM;
    billingPeriod: CreditBillingPeriodENUM;
    allotmentCredits: string;
    overageCapCredits: string | null;
    rolloverPercent: number;
    thresholdPercents: number[];
    negotiatedOverageRateMicroCents: string | null;
    dailyCutoffCredits?: string | null;
    weeklyCutoffCredits?: string | null;
    dailyWarningCredits?: string | null;
    weeklyWarningCredits?: string | null;
}
/**
 * PATCH body for `CreditPolicyService.upsert` — a partial merge onto the
 * existing (or default) policy row. Host proxy layers may enforce a field split
 * between admin-only billing terms and org-level notification/velocity fields.
 */
export declare class UpdateCreditPolicyDTO {
    billingMode?: BillingModeENUM;
    billingPeriod?: CreditBillingPeriodENUM;
    allotmentCredits?: string;
    overageCapCredits?: string | null;
    rolloverPercent?: number;
    negotiatedOverageRateMicroCents?: string | null;
    thresholdPercents?: number[];
    dailyCutoffCredits?: string | null;
    weeklyCutoffCredits?: string | null;
    dailyWarningCredits?: string | null;
    weeklyWarningCredits?: string | null;
}
