export enum TokenBudgetBlockerENUM {
  DAY = 'DAY',
  WEEK = 'WEEK',
  MONTH = 'MONTH',
  YEAR = 'YEAR',
  CREDITS = 'CREDITS',
  // F2 (2026-07-11): subscription-inactive cutoff — SUSPENDED, or CANCELED past
  // currentPeriodEnd. Spec: docs/superpowers/specs/2026-07-11-f2-billing-spend-gate-design.md
  BILLING = 'BILLING',
}
