import { BillingModeENUM } from '../enums/billingMode.enum.js';
import { CreditCapWindowENUM } from '../enums/creditCapWindow.enum.js';
import { TokenBudgetBlockerENUM } from '../enums/tokenBudgetBlocker.enum.js';
/**
 * Credit-denominated verdict.
 * All bigint quantities are stringified at the response boundary, mirroring
 * `CreditBalanceDTO` (../credit/creditBalance.dto.ts). `remainingCredits` may
 * be a negative string once postpaid spend runs into the overage cap.
 */
export declare class CreditVerdictDTO {
    configured: boolean;
    canProceed: boolean;
    blockedBy: TokenBudgetBlockerENUM | null;
    boundWindow?: CreditCapWindowENUM | null;
    billingMode: BillingModeENUM;
    allotmentCredits: string;
    grantedCredits: string;
    spentCredits: string;
    remainingCredits: string;
    overageCapCredits: string | null;
    effectiveLimitCredits: string;
}
