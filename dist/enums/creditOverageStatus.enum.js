export var CreditOverageStatusENUM;
(function (CreditOverageStatusENUM) {
    CreditOverageStatusENUM["PENDING"] = "PENDING";
    CreditOverageStatusENUM["INVOICED"] = "INVOICED";
    /** Its invoice item is gone at Stripe, so it will never be paid. */
    CreditOverageStatusENUM["DELETED_AT_STRIPE"] = "DELETED_AT_STRIPE";
})(CreditOverageStatusENUM || (CreditOverageStatusENUM = {}));
