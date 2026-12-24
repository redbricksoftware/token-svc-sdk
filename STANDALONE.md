# Standalone Guide: `@redbricksoftware/token-svc-shared-dto`

This package contains the wire contracts (DTOs, enums), webhook HMAC signing/verification primitives, and SSRF URL guards for the standalone `token-svc` ecosystem:

- **Backend service:** [`redbricksoftware/token-svc`](https://github.com/redbricksoftware/token-svc)
- **React UI + hooks:** [`redbricksoftware/token-svc-ui`](https://github.com/redbricksoftware/token-svc-ui)
- **Shared contracts:** `redbricksoftware/token-svc-shared-dto` (this repo)

It has **zero private dependencies**. Its only runtime dependency is `ipaddr.js`. NestJS, Swagger, `class-validator`, `class-transformer`, and `reflect-metadata` are **optional peer dependencies**.

---

## 1. Installation

```bash
npm install github:redbricksoftware/token-svc-shared-dto
```

To pin to a specific commit or tag:

```bash
npm install github:redbricksoftware/token-svc-shared-dto#v0.1.0
```

### Optional peer dependencies (Node.js / NestJS backends)

If you use the DTO classes at runtime for request validation (`ValidationPipe`) or Swagger generation:

```bash
npm install @nestjs/common @nestjs/swagger class-validator class-transformer reflect-metadata
```

If you only use **types**, **enums**, or **`/network`** helpers, you do **not** need any peer dependencies.

---

## 2. Usage in Node.js Backends

### Validating / typing HTTP calls to `token-svc`

```ts
import {
  PostAdminUsageDTO,
  CreditVerdictDTO,
  BillingModeENUM,
} from '@redbricksoftware/token-svc-shared-dto';
```

Or use subpath imports (recommended for tree-shaking and clarity):

```ts
import { PostAdminUsageDTO } from '@redbricksoftware/token-svc-shared-dto/token-svc/postAdminUsage.dto';
import type { DailyUsageRollupResponseDTO } from '@redbricksoftware/token-svc-shared-dto/token-svc/costSummary.dto';
import { BillingModeENUM } from '@redbricksoftware/token-svc-shared-dto/enums/billingMode.enum';
```

### Verifying outbound webhooks from `token-svc`

`token-svc` signs every alert and billing-export webhook using HMAC-SHA256. By default the headers use prefix `X-TokenSvc` (configurable via `WEBHOOK_HEADER_PREFIX` on `token-svc`):

- `X-TokenSvc-Timestamp` — Unix seconds when sent
- `X-TokenSvc-Event-Id` — Stable idempotency id for the event
- `X-TokenSvc-Signature-V2` — `sha256=<hex>` over `v2.<timestamp>.<eventId>.<rawBody>`
- `X-TokenSvc-Signature` — `sha256=<hex>` over `<rawBody>` (legacy)

```ts
import {
  parseWebhookTimestamp,
  verifyWebhookSignature,
} from '@redbricksoftware/token-svc-shared-dto/network';

export function verifyTokenSvcWebhook(
  rawBody: string,
  headers: Record<string, string | undefined>,
  secret: string,
  prefix = 'X-TokenSvc',
): { ok: true; eventId: string } | { ok: false; reason: string } {
  const lower = Object.fromEntries(
    Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]),
  );
  const ts = lower[`${prefix.toLowerCase()}-timestamp`];
  const eventId = lower[`${prefix.toLowerCase()}-event-id`];
  const sigV2 = lower[`${prefix.toLowerCase()}-signature-v2`];

  if (!ts || !eventId || !sigV2) {
    return { ok: false, reason: 'missing_signature_headers' };
  }
  const tsMs = parseWebhookTimestamp(ts);
  if (tsMs === null || Math.abs(Date.now() - tsMs) > 5 * 60_000) {
    return { ok: false, reason: 'timestamp_out_of_window' };
  }
  const canonical = `v2.${ts}.${eventId}.${rawBody}`;
  if (!verifyWebhookSignature(canonical, sigV2, secret)) {
    return { ok: false, reason: 'invalid_signature' };
  }
  return { ok: true, eventId };
}
```

### SSRF protection for user-supplied webhook URLs

```ts
import { assertPublicUrlAsync } from '@redbricksoftware/token-svc-shared-dto/network';

// Throws if URL uses a disallowed scheme, resolves to loopback/RFC-1918/IMDS, or times out.
await assertPublicUrlAsync('https://example.com/webhooks/tokens', {
  allowedSchemes: new Set(['https:']),
});
```

---

## 3. Usage in Browser Frontends (Important!)

**Never** import from the root barrel (`@redbricksoftware/token-svc-shared-dto`) in browser code — the root barrel re-exports `/network` (which uses `node:crypto` and `node:dns/promises`) and decorated DTO classes (which drag in `@nestjs/swagger` and `class-validator`).

Instead:
- Use `import type { ... }` from subpath exports:
  ```ts
  import type { OrgRowDTO, UpdateOrgDTO } from '@redbricksoftware/token-svc-shared-dto/token-svc/org.dto';
  import type { CreditVerdictDTO } from '@redbricksoftware/token-svc-shared-dto/token-svc/creditCheck.dto';
  ```
- Value-import enums directly from `/enums/*`:
  ```ts
  import { TokenBudgetBlockerENUM } from '@redbricksoftware/token-svc-shared-dto/enums/tokenBudgetBlocker.enum';
  ```

---

## 4. Money & BigInt Conventions

To prevent IEEE-754 floating-point precision loss:
- All **token counts**, **cents**, and **micro-credits** (1 credit = 1,000,000 micro-credits) are serialized as **decimal strings** on the wire (e.g. `"1000"`, `"12345"`, `"-10"`).
- Token prices are integer **micro-cents per token** (1 cent = 1,000,000 micro-cents).
- Parse with `BigInt(value)` in TypeScript rather than `Number(value)`.

---

## 5. Available Exports

### `src/token-svc/`
- `org.dto.ts` — `CreateOrgDTO`, `UpdateOrgDTO`, `OrgRowDTO`
- `apiKey.dto.ts` — `CreateOrgApiKeyDTO`, `OrgApiKeyIssuedDTO`, `ApiKeyRowDTO`
- `webhookConfig.dto.ts` — `UpdateOrgWebhooksDTO`, `OrgWebhooksDTO`
- `llm.dto.ts` — `CreateLlmDTO`, `UpdateLlmDTO`, `LlmRowDTO`
- `model.dto.ts` — `CreateModelDTO`, `UpdateModelDTO`, `ModelRowDTO`
- `modelPrice.dto.ts` — `SetModelPriceDTO`, `ModelPriceRowDTO`
- `catalogPublic.dto.ts` — `PublicLlmDTO`, `PublicModelPriceDTO`, `PublicModelDTO`
- `usageEvent.dto.ts` — `PostUsageDTO`, `UsageBalancesDTO`, `UsageEventResponseDTO`, `UsageEventRowDTO`
- `postAdminUsage.dto.ts` — `PostAdminUsageDTO`
- `costSummary.dto.ts` — `DailyUsageRollupResponseDTO`, `UsageBreakdownResponseDTO`, `CrossOrgCostSummaryDTO`
- `creditCheck.dto.ts` — `CreditVerdictDTO`
- `creditEstimate.dto.ts` — `TokenEstimateDTO`, `CreditEstimateRequestDTO`, `CreditEstimateDTO`
- `creditPolicy.dto.ts` — `CreditPolicyDTO`, `UpdateCreditPolicyDTO`
- `creditOverage.dto.ts` — `CreditOverageDTO`
- `billingExport.dto.ts` — `TriggerBillingExportDTO`, `BillingExportRunRowDTO`, `BillingExportPayloadDTO`, `BillingExportPeriodDTO`, `BillingExportBreakdownRowDTO`
- `budgetConfig.dto.ts`, `budgetCheck.dto.ts` — legacy cents budget shapes

### `src/enums/`
- `TokenApiKeyScopeENUM`
- `TokenAlertThresholdENUM`
- `TokenBillingExportStatusENUM`
- `TokenBudgetBlockerENUM`
- `BillingModeENUM`
- `CreditBillingPeriodENUM`
- `CreditCapWindowENUM`
- `CreditGrantSourceENUM`
- `CreditOverageStatusENUM`
