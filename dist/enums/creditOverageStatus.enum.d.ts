export declare enum CreditOverageStatusENUM {
    PENDING = "PENDING",
    INVOICED = "INVOICED",
    /** Its invoice item is gone at Stripe, so it will never be paid. */
    DELETED_AT_STRIPE = "DELETED_AT_STRIPE"
}
