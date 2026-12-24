export var TokenBudgetBlockerENUM;
(function (TokenBudgetBlockerENUM) {
    TokenBudgetBlockerENUM["DAY"] = "DAY";
    TokenBudgetBlockerENUM["WEEK"] = "WEEK";
    TokenBudgetBlockerENUM["MONTH"] = "MONTH";
    TokenBudgetBlockerENUM["YEAR"] = "YEAR";
    TokenBudgetBlockerENUM["CREDITS"] = "CREDITS";
    // F2 (2026-07-11): subscription-inactive cutoff — SUSPENDED, or CANCELED past
    // currentPeriodEnd. Spec: docs/superpowers/specs/2026-07-11-f2-billing-spend-gate-design.md
    TokenBudgetBlockerENUM["BILLING"] = "BILLING";
})(TokenBudgetBlockerENUM || (TokenBudgetBlockerENUM = {}));
