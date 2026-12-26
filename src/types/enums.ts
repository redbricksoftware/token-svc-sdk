export enum BillingModeENUM {
  PREPAID = 'PREPAID',
  POSTPAID = 'POSTPAID',
}

export enum CreditBillingPeriodENUM {
  MONTHLY = 'MONTHLY',
  QUARTERLY = 'QUARTERLY',
  ANNUALLY = 'ANNUALLY',
}

export enum CreditCapWindowENUM {
  DAY = 'DAY',
  WEEK = 'WEEK',
  PERIOD = 'PERIOD',
}

export enum CreditGrantSourceENUM {
  PLAN_ALLOTMENT = 'PLAN_ALLOTMENT',
  TOP_UP = 'TOP_UP',
  PROMO = 'PROMO',
  ADJUSTMENT = 'ADJUSTMENT',
  ROLLOVER = 'ROLLOVER',
}

export enum CreditOverageStatusENUM {
  PENDING = 'PENDING',
  INVOICED = 'INVOICED',
  DELETED_AT_STRIPE = 'DELETED_AT_STRIPE',
}

export enum CreditRateCardStatusENUM {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  RETIRED = 'RETIRED',
}

export enum TokenAlertThresholdENUM {
  WARNING = 'WARNING',
  CUTOFF = 'CUTOFF',
}

export enum TokenApiKeyScopeENUM {
  ORG = 'ORG',
  ADMIN = 'ADMIN',
}

export enum TokenBillingExportStatusENUM {
  PENDING = 'PENDING',
  DELIVERED = 'DELIVERED',
  FAILED = 'FAILED',
}

export enum TokenBudgetBlockerENUM {
  DAY = 'DAY',
  WEEK = 'WEEK',
  MONTH = 'MONTH',
  YEAR = 'YEAR',
  CREDITS = 'CREDITS',
  BILLING = 'BILLING',
}

export enum MeterAggregationENUM {
  SUM = 'SUM',
  COUNT = 'COUNT',
  UNIQUE_COUNT = 'UNIQUE_COUNT',
  MAX = 'MAX',
  LAST = 'LAST',
  TIME_WEIGHTED = 'TIME_WEIGHTED',
}

export enum MeterEventSourceENUM {
  API = 'API',
  MANUAL = 'MANUAL',
  SYSTEM = 'SYSTEM',
}

export enum PricingModelENUM {
  PER_UNIT = 'PER_UNIT',
  GRADUATED = 'GRADUATED',
  VOLUME = 'VOLUME',
  PACKAGE = 'PACKAGE',
}

export enum ChargeKindENUM {
  BASE_FEE = 'BASE_FEE',
  FLAT_FEE = 'FLAT_FEE',
}

export enum ChargeCadenceENUM {
  ONE_TIME = 'ONE_TIME',
  MONTHLY = 'MONTHLY',
  QUARTERLY = 'QUARTERLY',
  ANNUALLY = 'ANNUALLY',
}

export enum MeterRateCardStatusENUM {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  RETIRED = 'RETIRED',
}

export enum MeterCapWindowENUM {
  DAY = 'DAY',
  WEEK = 'WEEK',
  MONTH = 'MONTH',
  PERIOD = 'PERIOD',
}

export enum BillingTargetTypeENUM {
  CSV_TEMPLATE = 'CSV_TEMPLATE',
  HTTP_MAPPED = 'HTTP_MAPPED',
  STRIPE = 'STRIPE',
}

export enum BillingTargetCadenceENUM {
  MANUAL = 'MANUAL',
  DAILY = 'DAILY',
  WEEKLY = 'WEEKLY',
  MONTHLY = 'MONTHLY',
}

export enum BillingSubmissionStatusENUM {
  PENDING = 'PENDING',
  SUBMITTED = 'SUBMITTED',
  FAILED = 'FAILED',
}

export enum MappingTransformENUM {
  IDENTITY = 'IDENTITY',
  CENTS_TO_DECIMAL = 'CENTS_TO_DECIMAL',
  CENTS_TO_USD = 'CENTS_TO_USD',
  ISO_DATE = 'ISO_DATE',
  ISO_DATE_ONLY = 'ISO_DATE_ONLY',
  UPPERCASE = 'UPPERCASE',
  LOWERCASE = 'LOWERCASE',
  MICRO_TO_DECIMAL = 'MICRO_TO_DECIMAL',
  STRING = 'STRING',
  NUMBER = 'NUMBER',
}

export enum WebhookEventTypeENUM {
  CREDIT_THRESHOLD_REACHED = 'credit.threshold_reached',
  CREDIT_SOFT_CAP_REACHED = 'credit.soft_cap_reached',
  CREDIT_HARD_CAP_REACHED = 'credit.hard_cap_reached',
  CREDIT_VELOCITY_CUTOFF_REACHED = 'credit.velocity_cutoff_reached',
  CREDIT_OVERAGE_STARTED = 'credit.overage_started',
  CREDIT_OVERAGE_CAP_REACHED = 'credit.overage_cap_reached',
  CREDIT_OVERAGE_CLOSED = 'credit.overage_closed',
  METER_THRESHOLD_REACHED = 'meter.threshold_reached',
  METER_SOFT_CAP_REACHED = 'meter.soft_cap_reached',
  METER_HARD_CAP_REACHED = 'meter.hard_cap_reached',
  WEBHOOK_TEST = 'webhook.test',
}

export enum WebhookDeliveryStatusENUM {
  DELIVERED = 'DELIVERED',
  FAILED = 'FAILED',
  SKIPPED = 'SKIPPED',
}

export enum MeterBreakdownGranularityENUM {
  DAY = 'day',
  HOUR = 'hour',
}

export enum OrgBillingModeENUM {
  INDEPENDENT = 'INDEPENDENT',
  ROLL_UP_TO_PARENT = 'ROLL_UP_TO_PARENT',
}

export enum OrgCreditPoolModeENUM {
  ISOLATED = 'ISOLATED',
  SHARED_WITH_PARENT = 'SHARED_WITH_PARENT',
}

export enum CreditOutagePolicyENUM {
  FAIL_CLOSED = 'FAIL_CLOSED',
  FAIL_OPEN_CAPPED = 'FAIL_OPEN_CAPPED',
  FAIL_OPEN = 'FAIL_OPEN',
}

export enum ApiKeyClassENUM {
  ORG_RUNTIME = 'org_runtime',
  ORG_ADMIN = 'org_admin',
  PLATFORM_OPS = 'platform_ops',
}

export enum ApiKeyScopeModeENUM {
  SINGLE_ORG = 'single_org',
  ORG_SUBTREE = 'org_subtree',
  PLATFORM = 'platform',
}
