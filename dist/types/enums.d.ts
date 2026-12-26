export declare enum BillingModeENUM {
    PREPAID = "PREPAID",
    POSTPAID = "POSTPAID"
}
export declare enum CreditBillingPeriodENUM {
    MONTHLY = "MONTHLY",
    QUARTERLY = "QUARTERLY",
    ANNUALLY = "ANNUALLY"
}
export declare enum CreditCapWindowENUM {
    DAY = "DAY",
    WEEK = "WEEK",
    PERIOD = "PERIOD"
}
export declare enum CreditGrantSourceENUM {
    PLAN_ALLOTMENT = "PLAN_ALLOTMENT",
    TOP_UP = "TOP_UP",
    PROMO = "PROMO",
    ADJUSTMENT = "ADJUSTMENT",
    ROLLOVER = "ROLLOVER"
}
export declare enum CreditOverageStatusENUM {
    PENDING = "PENDING",
    INVOICED = "INVOICED",
    DELETED_AT_STRIPE = "DELETED_AT_STRIPE"
}
export declare enum CreditRateCardStatusENUM {
    DRAFT = "DRAFT",
    PUBLISHED = "PUBLISHED",
    RETIRED = "RETIRED"
}
export declare enum TokenAlertThresholdENUM {
    WARNING = "WARNING",
    CUTOFF = "CUTOFF"
}
export declare enum TokenApiKeyScopeENUM {
    ORG = "ORG",
    ADMIN = "ADMIN"
}
export declare enum TokenBillingExportStatusENUM {
    PENDING = "PENDING",
    DELIVERED = "DELIVERED",
    FAILED = "FAILED"
}
export declare enum TokenBudgetBlockerENUM {
    DAY = "DAY",
    WEEK = "WEEK",
    MONTH = "MONTH",
    YEAR = "YEAR",
    CREDITS = "CREDITS",
    BILLING = "BILLING"
}
export declare enum MeterAggregationENUM {
    SUM = "SUM",
    COUNT = "COUNT",
    UNIQUE_COUNT = "UNIQUE_COUNT",
    MAX = "MAX",
    LAST = "LAST",
    TIME_WEIGHTED = "TIME_WEIGHTED"
}
export declare enum MeterEventSourceENUM {
    API = "API",
    MANUAL = "MANUAL",
    SYSTEM = "SYSTEM"
}
export declare enum PricingModelENUM {
    PER_UNIT = "PER_UNIT",
    GRADUATED = "GRADUATED",
    VOLUME = "VOLUME",
    PACKAGE = "PACKAGE"
}
export declare enum ChargeKindENUM {
    BASE_FEE = "BASE_FEE",
    FLAT_FEE = "FLAT_FEE"
}
export declare enum ChargeCadenceENUM {
    ONE_TIME = "ONE_TIME",
    MONTHLY = "MONTHLY",
    QUARTERLY = "QUARTERLY",
    ANNUALLY = "ANNUALLY"
}
export declare enum MeterRateCardStatusENUM {
    DRAFT = "DRAFT",
    PUBLISHED = "PUBLISHED",
    RETIRED = "RETIRED"
}
export declare enum MeterCapWindowENUM {
    DAY = "DAY",
    WEEK = "WEEK",
    MONTH = "MONTH",
    PERIOD = "PERIOD"
}
export declare enum BillingTargetTypeENUM {
    CSV_TEMPLATE = "CSV_TEMPLATE",
    HTTP_MAPPED = "HTTP_MAPPED",
    STRIPE = "STRIPE"
}
export declare enum BillingTargetCadenceENUM {
    MANUAL = "MANUAL",
    DAILY = "DAILY",
    WEEKLY = "WEEKLY",
    MONTHLY = "MONTHLY"
}
export declare enum BillingSubmissionStatusENUM {
    PENDING = "PENDING",
    SUBMITTED = "SUBMITTED",
    FAILED = "FAILED"
}
export declare enum MappingTransformENUM {
    IDENTITY = "IDENTITY",
    CENTS_TO_DECIMAL = "CENTS_TO_DECIMAL",
    CENTS_TO_USD = "CENTS_TO_USD",
    ISO_DATE = "ISO_DATE",
    ISO_DATE_ONLY = "ISO_DATE_ONLY",
    UPPERCASE = "UPPERCASE",
    LOWERCASE = "LOWERCASE",
    MICRO_TO_DECIMAL = "MICRO_TO_DECIMAL",
    STRING = "STRING",
    NUMBER = "NUMBER"
}
export declare enum WebhookEventTypeENUM {
    CREDIT_THRESHOLD_REACHED = "credit.threshold_reached",
    CREDIT_SOFT_CAP_REACHED = "credit.soft_cap_reached",
    CREDIT_HARD_CAP_REACHED = "credit.hard_cap_reached",
    CREDIT_VELOCITY_CUTOFF_REACHED = "credit.velocity_cutoff_reached",
    CREDIT_OVERAGE_STARTED = "credit.overage_started",
    CREDIT_OVERAGE_CAP_REACHED = "credit.overage_cap_reached",
    CREDIT_OVERAGE_CLOSED = "credit.overage_closed",
    METER_THRESHOLD_REACHED = "meter.threshold_reached",
    METER_SOFT_CAP_REACHED = "meter.soft_cap_reached",
    METER_HARD_CAP_REACHED = "meter.hard_cap_reached",
    DISCOUNT_EXPIRING_SOON = "discount.expiring_soon",
    DISCOUNT_CAP_REACHED = "discount.cap_reached",
    WEBHOOK_TEST = "webhook.test"
}
export declare enum WebhookDeliveryStatusENUM {
    DELIVERED = "DELIVERED",
    FAILED = "FAILED",
    SKIPPED = "SKIPPED"
}
export declare enum MeterBreakdownGranularityENUM {
    DAY = "day",
    HOUR = "hour"
}
export declare enum OrgBillingModeENUM {
    INDEPENDENT = "INDEPENDENT",
    ROLL_UP_TO_PARENT = "ROLL_UP_TO_PARENT"
}
export declare enum OrgCreditPoolModeENUM {
    ISOLATED = "ISOLATED",
    SHARED_WITH_PARENT = "SHARED_WITH_PARENT"
}
export declare enum CreditOutagePolicyENUM {
    FAIL_CLOSED = "FAIL_CLOSED",
    FAIL_OPEN_CAPPED = "FAIL_OPEN_CAPPED",
    FAIL_OPEN = "FAIL_OPEN"
}
export declare enum ApiKeyClassENUM {
    ORG_RUNTIME = "org_runtime",
    ORG_ADMIN = "org_admin",
    PLATFORM_OPS = "platform_ops"
}
export declare enum ApiKeyScopeModeENUM {
    SINGLE_ORG = "single_org",
    ORG_SUBTREE = "org_subtree",
    PLATFORM = "platform"
}
export declare enum DiscountTypeENUM {
    PERCENTAGE = "PERCENTAGE",
    FIXED_AMOUNT = "FIXED_AMOUNT",
    BONUS_UNITS = "BONUS_UNITS",
    FIXED_UNIT_PRICE = "FIXED_UNIT_PRICE"
}
export declare enum DiscountScopeTypeENUM {
    ALL_CHARGES = "ALL_CHARGES",
    ALL_METERS = "ALL_METERS",
    METER = "METER",
    ALL_FEES = "ALL_FEES",
    FEE_SKU = "FEE_SKU",
    FEE_KIND = "FEE_KIND",
    ALL_LLM = "ALL_LLM",
    LLM_MODEL = "LLM_MODEL",
    FEATURE_TAG = "FEATURE_TAG",
    CREDIT_OVERAGE = "CREDIT_OVERAGE"
}
export declare enum DiscountStackingModeENUM {
    STACKABLE = "STACKABLE",
    EXCLUSIVE = "EXCLUSIVE",
    BEST_ONLY = "BEST_ONLY"
}
export declare enum DiscountCompoundModeENUM {
    COMPOUND = "COMPOUND",
    ADDITIVE = "ADDITIVE"
}
export declare enum DiscountDurationTypeENUM {
    FOREVER = "FOREVER",
    FIXED_PERIODS = "FIXED_PERIODS",
    DATE_RANGE = "DATE_RANGE",
    ONE_TIME = "ONE_TIME"
}
export declare enum DiscountCreditImpactENUM {
    BILLING_ONLY = "BILLING_ONLY",
    REDUCE_CREDITS = "REDUCE_CREDITS"
}
export declare enum OrgDiscountStatusENUM {
    ACTIVE = "ACTIVE",
    PAUSED = "PAUSED",
    EXPIRED = "EXPIRED",
    REVOKED = "REVOKED"
}
