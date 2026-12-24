import { BillingModeENUM } from '../enums/billingMode.enum.js';
import { CreditOverageStatusENUM } from '../enums/creditOverageStatus.enum.js';
/**
 * A postpaid true-up row. D's `PeriodCloseService.closePeriod`
 * writes these PENDING (idempotently, via ON CONFLICT (orgId, periodKey));
 * Workstream C's Stripe invoicing reads PENDING rows and stamps them INVOICED
 * with a `stripeInvoiceLineRef`.
 */
export declare class CreditOverageDTO {
    id: string;
    orgId: string;
    periodKey: string;
    periodStart: Date;
    periodEnd: Date;
    overageCredits: string;
    billingMode: BillingModeENUM;
    status: CreditOverageStatusENUM;
    stripeInvoiceLineRef: string | null;
}
