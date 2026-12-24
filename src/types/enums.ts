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
