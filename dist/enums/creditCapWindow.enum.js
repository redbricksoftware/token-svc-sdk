/**
 * The spend window whose cap bound a credit refusal.
 *
 * PERIOD is the billing period the credit allotment itself is scoped to
 * (`org_credit_policy.billing_period`); DAY and WEEK are the sub-period
 * velocity caps that replace the retiring cents-denominated
 * `org_budget_configs.daily/weeklyCutoffCents`. They share the UTC-calendar
 * boundaries the cents system used — DAY is midnight-to-midnight UTC, WEEK is
 * the ISO week starting Monday 00:00 UTC.
 */
export var CreditCapWindowENUM;
(function (CreditCapWindowENUM) {
    CreditCapWindowENUM["DAY"] = "DAY";
    CreditCapWindowENUM["WEEK"] = "WEEK";
    CreditCapWindowENUM["PERIOD"] = "PERIOD";
})(CreditCapWindowENUM || (CreditCapWindowENUM = {}));
