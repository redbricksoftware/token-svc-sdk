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
export var CreditRateCardStatusENUM;
(function (CreditRateCardStatusENUM) {
    CreditRateCardStatusENUM["DRAFT"] = "DRAFT";
    CreditRateCardStatusENUM["PUBLISHED"] = "PUBLISHED";
    CreditRateCardStatusENUM["RETIRED"] = "RETIRED";
})(CreditRateCardStatusENUM || (CreditRateCardStatusENUM = {}));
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
export var MeterAggregationENUM;
(function (MeterAggregationENUM) {
    MeterAggregationENUM["SUM"] = "SUM";
    MeterAggregationENUM["COUNT"] = "COUNT";
    MeterAggregationENUM["UNIQUE_COUNT"] = "UNIQUE_COUNT";
    MeterAggregationENUM["MAX"] = "MAX";
    MeterAggregationENUM["LAST"] = "LAST";
    MeterAggregationENUM["TIME_WEIGHTED"] = "TIME_WEIGHTED";
})(MeterAggregationENUM || (MeterAggregationENUM = {}));
export var MeterEventSourceENUM;
(function (MeterEventSourceENUM) {
    MeterEventSourceENUM["API"] = "API";
    MeterEventSourceENUM["MANUAL"] = "MANUAL";
    MeterEventSourceENUM["SYSTEM"] = "SYSTEM";
})(MeterEventSourceENUM || (MeterEventSourceENUM = {}));
export var PricingModelENUM;
(function (PricingModelENUM) {
    PricingModelENUM["PER_UNIT"] = "PER_UNIT";
    PricingModelENUM["GRADUATED"] = "GRADUATED";
    PricingModelENUM["VOLUME"] = "VOLUME";
    PricingModelENUM["PACKAGE"] = "PACKAGE";
})(PricingModelENUM || (PricingModelENUM = {}));
export var ChargeKindENUM;
(function (ChargeKindENUM) {
    ChargeKindENUM["BASE_FEE"] = "BASE_FEE";
    ChargeKindENUM["FLAT_FEE"] = "FLAT_FEE";
})(ChargeKindENUM || (ChargeKindENUM = {}));
export var ChargeCadenceENUM;
(function (ChargeCadenceENUM) {
    ChargeCadenceENUM["ONE_TIME"] = "ONE_TIME";
    ChargeCadenceENUM["MONTHLY"] = "MONTHLY";
    ChargeCadenceENUM["QUARTERLY"] = "QUARTERLY";
    ChargeCadenceENUM["ANNUALLY"] = "ANNUALLY";
})(ChargeCadenceENUM || (ChargeCadenceENUM = {}));
export var MeterRateCardStatusENUM;
(function (MeterRateCardStatusENUM) {
    MeterRateCardStatusENUM["DRAFT"] = "DRAFT";
    MeterRateCardStatusENUM["PUBLISHED"] = "PUBLISHED";
    MeterRateCardStatusENUM["RETIRED"] = "RETIRED";
})(MeterRateCardStatusENUM || (MeterRateCardStatusENUM = {}));
export var MeterCapWindowENUM;
(function (MeterCapWindowENUM) {
    MeterCapWindowENUM["DAY"] = "DAY";
    MeterCapWindowENUM["WEEK"] = "WEEK";
    MeterCapWindowENUM["MONTH"] = "MONTH";
    MeterCapWindowENUM["PERIOD"] = "PERIOD";
})(MeterCapWindowENUM || (MeterCapWindowENUM = {}));
export var BillingTargetTypeENUM;
(function (BillingTargetTypeENUM) {
    BillingTargetTypeENUM["CSV_TEMPLATE"] = "CSV_TEMPLATE";
    BillingTargetTypeENUM["HTTP_MAPPED"] = "HTTP_MAPPED";
    BillingTargetTypeENUM["STRIPE"] = "STRIPE";
})(BillingTargetTypeENUM || (BillingTargetTypeENUM = {}));
export var BillingTargetCadenceENUM;
(function (BillingTargetCadenceENUM) {
    BillingTargetCadenceENUM["MANUAL"] = "MANUAL";
    BillingTargetCadenceENUM["DAILY"] = "DAILY";
    BillingTargetCadenceENUM["WEEKLY"] = "WEEKLY";
    BillingTargetCadenceENUM["MONTHLY"] = "MONTHLY";
})(BillingTargetCadenceENUM || (BillingTargetCadenceENUM = {}));
export var BillingSubmissionStatusENUM;
(function (BillingSubmissionStatusENUM) {
    BillingSubmissionStatusENUM["PENDING"] = "PENDING";
    BillingSubmissionStatusENUM["SUBMITTED"] = "SUBMITTED";
    BillingSubmissionStatusENUM["FAILED"] = "FAILED";
})(BillingSubmissionStatusENUM || (BillingSubmissionStatusENUM = {}));
export var MappingTransformENUM;
(function (MappingTransformENUM) {
    MappingTransformENUM["IDENTITY"] = "IDENTITY";
    MappingTransformENUM["CENTS_TO_DECIMAL"] = "CENTS_TO_DECIMAL";
    MappingTransformENUM["CENTS_TO_USD"] = "CENTS_TO_USD";
    MappingTransformENUM["ISO_DATE"] = "ISO_DATE";
    MappingTransformENUM["ISO_DATE_ONLY"] = "ISO_DATE_ONLY";
    MappingTransformENUM["UPPERCASE"] = "UPPERCASE";
    MappingTransformENUM["LOWERCASE"] = "LOWERCASE";
    MappingTransformENUM["MICRO_TO_DECIMAL"] = "MICRO_TO_DECIMAL";
    MappingTransformENUM["STRING"] = "STRING";
    MappingTransformENUM["NUMBER"] = "NUMBER";
})(MappingTransformENUM || (MappingTransformENUM = {}));
export var WebhookEventTypeENUM;
(function (WebhookEventTypeENUM) {
    WebhookEventTypeENUM["CREDIT_THRESHOLD_REACHED"] = "credit.threshold_reached";
    WebhookEventTypeENUM["CREDIT_SOFT_CAP_REACHED"] = "credit.soft_cap_reached";
    WebhookEventTypeENUM["CREDIT_HARD_CAP_REACHED"] = "credit.hard_cap_reached";
    WebhookEventTypeENUM["CREDIT_VELOCITY_CUTOFF_REACHED"] = "credit.velocity_cutoff_reached";
    WebhookEventTypeENUM["CREDIT_OVERAGE_STARTED"] = "credit.overage_started";
    WebhookEventTypeENUM["CREDIT_OVERAGE_CAP_REACHED"] = "credit.overage_cap_reached";
    WebhookEventTypeENUM["CREDIT_OVERAGE_CLOSED"] = "credit.overage_closed";
    WebhookEventTypeENUM["METER_THRESHOLD_REACHED"] = "meter.threshold_reached";
    WebhookEventTypeENUM["METER_SOFT_CAP_REACHED"] = "meter.soft_cap_reached";
    WebhookEventTypeENUM["METER_HARD_CAP_REACHED"] = "meter.hard_cap_reached";
    WebhookEventTypeENUM["WEBHOOK_TEST"] = "webhook.test";
})(WebhookEventTypeENUM || (WebhookEventTypeENUM = {}));
export var WebhookDeliveryStatusENUM;
(function (WebhookDeliveryStatusENUM) {
    WebhookDeliveryStatusENUM["DELIVERED"] = "DELIVERED";
    WebhookDeliveryStatusENUM["FAILED"] = "FAILED";
    WebhookDeliveryStatusENUM["SKIPPED"] = "SKIPPED";
})(WebhookDeliveryStatusENUM || (WebhookDeliveryStatusENUM = {}));
export var MeterBreakdownGranularityENUM;
(function (MeterBreakdownGranularityENUM) {
    MeterBreakdownGranularityENUM["DAY"] = "day";
    MeterBreakdownGranularityENUM["HOUR"] = "hour";
})(MeterBreakdownGranularityENUM || (MeterBreakdownGranularityENUM = {}));
export var OrgBillingModeENUM;
(function (OrgBillingModeENUM) {
    OrgBillingModeENUM["INDEPENDENT"] = "INDEPENDENT";
    OrgBillingModeENUM["ROLL_UP_TO_PARENT"] = "ROLL_UP_TO_PARENT";
})(OrgBillingModeENUM || (OrgBillingModeENUM = {}));
export var OrgCreditPoolModeENUM;
(function (OrgCreditPoolModeENUM) {
    OrgCreditPoolModeENUM["ISOLATED"] = "ISOLATED";
    OrgCreditPoolModeENUM["SHARED_WITH_PARENT"] = "SHARED_WITH_PARENT";
})(OrgCreditPoolModeENUM || (OrgCreditPoolModeENUM = {}));
export var CreditOutagePolicyENUM;
(function (CreditOutagePolicyENUM) {
    CreditOutagePolicyENUM["FAIL_CLOSED"] = "FAIL_CLOSED";
    CreditOutagePolicyENUM["FAIL_OPEN_CAPPED"] = "FAIL_OPEN_CAPPED";
    CreditOutagePolicyENUM["FAIL_OPEN"] = "FAIL_OPEN";
})(CreditOutagePolicyENUM || (CreditOutagePolicyENUM = {}));
export var ApiKeyClassENUM;
(function (ApiKeyClassENUM) {
    ApiKeyClassENUM["ORG_RUNTIME"] = "org_runtime";
    ApiKeyClassENUM["ORG_ADMIN"] = "org_admin";
    ApiKeyClassENUM["PLATFORM_OPS"] = "platform_ops";
})(ApiKeyClassENUM || (ApiKeyClassENUM = {}));
export var ApiKeyScopeModeENUM;
(function (ApiKeyScopeModeENUM) {
    ApiKeyScopeModeENUM["SINGLE_ORG"] = "single_org";
    ApiKeyScopeModeENUM["ORG_SUBTREE"] = "org_subtree";
    ApiKeyScopeModeENUM["PLATFORM"] = "platform";
})(ApiKeyScopeModeENUM || (ApiKeyScopeModeENUM = {}));
