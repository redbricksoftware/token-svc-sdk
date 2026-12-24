export var BillingModeENUM;
(function (BillingModeENUM) {
    BillingModeENUM["PREPAID"] = "PREPAID";
    BillingModeENUM["POSTPAID"] = "POSTPAID";
})(BillingModeENUM || (BillingModeENUM = {}));
export var CreditBillingPeriodENUM;
(function (CreditBillingPeriodENUM) {
    CreditBillingPeriodENUM["MONTHLY"] = "MONTHLY";
    CreditBillingPeriodENUM["QUARTERLY"] = "QUARTERLY";
    CreditBillingPeriodENUM["ANNUALLY"] = "ANNUALLY";
})(CreditBillingPeriodENUM || (CreditBillingPeriodENUM = {}));
export var CreditCapWindowENUM;
(function (CreditCapWindowENUM) {
    CreditCapWindowENUM["DAY"] = "DAY";
    CreditCapWindowENUM["WEEK"] = "WEEK";
    CreditCapWindowENUM["PERIOD"] = "PERIOD";
})(CreditCapWindowENUM || (CreditCapWindowENUM = {}));
export var CreditGrantSourceENUM;
(function (CreditGrantSourceENUM) {
    CreditGrantSourceENUM["PLAN_ALLOTMENT"] = "PLAN_ALLOTMENT";
    CreditGrantSourceENUM["TOP_UP"] = "TOP_UP";
    CreditGrantSourceENUM["PROMO"] = "PROMO";
    CreditGrantSourceENUM["ADJUSTMENT"] = "ADJUSTMENT";
    CreditGrantSourceENUM["ROLLOVER"] = "ROLLOVER";
})(CreditGrantSourceENUM || (CreditGrantSourceENUM = {}));
export var CreditOverageStatusENUM;
(function (CreditOverageStatusENUM) {
    CreditOverageStatusENUM["PENDING"] = "PENDING";
    CreditOverageStatusENUM["INVOICED"] = "INVOICED";
    CreditOverageStatusENUM["DELETED_AT_STRIPE"] = "DELETED_AT_STRIPE";
})(CreditOverageStatusENUM || (CreditOverageStatusENUM = {}));
export var TokenAlertThresholdENUM;
(function (TokenAlertThresholdENUM) {
    TokenAlertThresholdENUM["WARNING"] = "WARNING";
    TokenAlertThresholdENUM["CUTOFF"] = "CUTOFF";
})(TokenAlertThresholdENUM || (TokenAlertThresholdENUM = {}));
export var TokenApiKeyScopeENUM;
(function (TokenApiKeyScopeENUM) {
    TokenApiKeyScopeENUM["ORG"] = "ORG";
    TokenApiKeyScopeENUM["ADMIN"] = "ADMIN";
})(TokenApiKeyScopeENUM || (TokenApiKeyScopeENUM = {}));
export var TokenBillingExportStatusENUM;
(function (TokenBillingExportStatusENUM) {
    TokenBillingExportStatusENUM["PENDING"] = "PENDING";
    TokenBillingExportStatusENUM["DELIVERED"] = "DELIVERED";
    TokenBillingExportStatusENUM["FAILED"] = "FAILED";
})(TokenBillingExportStatusENUM || (TokenBillingExportStatusENUM = {}));
export var TokenBudgetBlockerENUM;
(function (TokenBudgetBlockerENUM) {
    TokenBudgetBlockerENUM["DAY"] = "DAY";
    TokenBudgetBlockerENUM["WEEK"] = "WEEK";
    TokenBudgetBlockerENUM["MONTH"] = "MONTH";
    TokenBudgetBlockerENUM["YEAR"] = "YEAR";
    TokenBudgetBlockerENUM["CREDITS"] = "CREDITS";
    TokenBudgetBlockerENUM["BILLING"] = "BILLING";
})(TokenBudgetBlockerENUM || (TokenBudgetBlockerENUM = {}));
