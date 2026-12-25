# `@redbricksoftware/token-svc-sdk`

Zero-dependency TypeScript SDK, pure wire types/enums, streaming reverse-proxy handlers, and webhook signature verification for [`@redbricksoftware/token-svc`](https://github.com/redbricksoftware/token-svc) — the open-source **usage-based metering, rating, credit/cap ledger, and billing-submission platform**.

- **Zero runtime dependencies** and **zero peer dependencies** (no NestJS, TypeORM, or `class-validator`).
- **MIT licensed**, npmjs-ready.
- **Four clean subpath exports:**
  - `@redbricksoftware/token-svc-sdk` — pure TS wire types, enums, `TokenSvcApiError`, native-`fetch` `TokenSvcClient` (`createTokenSvcClient`), and `verifyTokenSvcWebhook`.
  - `@redbricksoftware/token-svc-sdk/types` — pure types & enums only (zero runtime client code, safe for browser bundles like `@redbricksoftware/token-svc-ui`).
  - `@redbricksoftware/token-svc-sdk/proxy` — drop-in authenticated streaming reverse-proxy handlers for both Web Fetch (`Request => Response`) and Node.js (`IncomingMessage/ServerResponse`) with segment-safe `stripPrefix`.
  - `@redbricksoftware/token-svc-sdk/webhooks` — `verifyTokenSvcWebhook` (V2 timestamped replay-safe + optional legacy V1 constant-time double-HMAC SHA-256 verification, supports rotated secret arrays), `parseTokenSvcWebhookEvent` (typed discriminated union parser), and `createTokenSvcWebhookRouter` (typed event dispatcher).

## Companion Repositories

- Service (Docker + GitHub): [`@redbricksoftware/token-svc`](https://github.com/redbricksoftware/token-svc)
- React Admin UI & hooks: [`@redbricksoftware/token-svc-ui`](https://github.com/redbricksoftware/token-svc-ui)

## Documentation

- [STANDALONE.md](./STANDALONE.md) — architecture, subpath exports, retry & auth contract, namespaces, and proxy details.
- [INTEGRATION_PROMPT.md](./INTEGRATION_PROMPT.md) — copy-paste agent prompt for integrating this SDK in a consumer project.

## Install

```bash
npm install @redbricksoftware/token-svc-sdk
# or from GitHub:
npm install github:redbricksoftware/token-svc-sdk
```

## Quick Start — Server / Script Client

```ts
import { createTokenSvcClient, TokenSvcApiError } from '@redbricksoftware/token-svc-sdk';

const client = createTokenSvcClient({
  baseUrl: process.env.TOKEN_SVC_URL!, // e.g. http://localhost:3001
  adminKey: process.env.TOKEN_SVC_ADMIN_KEY!, // sent as X-Admin-Key
  // apiKey: 'tok_live_...', // optional org key (sent as Authorization: Bearer)
  maxRetries: 2, // opt-in: retries safe methods or requests with idempotencyKey
  retryBaseDelayMs: 250, // exponential backoff + jitter; honors Retry-After
});

const org = await client.orgs.create({ name: 'Acme', currency: 'USD' });

try {
  // Token usage (single or batch)
  await client.usage.recordBatch({
    events: [
      {
        name: 'chat-completion',
        occurredAt: new Date().toISOString(),
        llm: 'anthropic',
        model: 'claude-sonnet-4-6',
        inputTokens: '1200',
        outputTokens: '300',
        idempotencyKey: 'evt_001',
      },
    ],
  });
} catch (err) {
  if (err instanceof TokenSvcApiError) {
    console.error(err.status, err.code, err.message);
  }
  throw err;
}
```

### Credit Rate Cards & Reconciliation

```ts
const card = await client.credit.createRateCard({
  slug: 'default',
  version: '1.0',
  creditValueMicroCents: '1000000',
  inputTokenRatio: '1',
  outputTokenRatio: '3',
  cacheWriteTokenRatio: '1.25',
  cacheReadTokenRatio: '0.1',
  marginTargetBps: 4000,
  marginFloorBps: 2000,
});
await client.credit.publishRateCard(card.id, { effectiveFrom: new Date().toISOString() });

const recon = await client.credit.getReconciliation({
  from: '2026-06-01T00:00:00Z',
  to: '2026-07-01T00:00:00Z',
  groupBy: 'model',
});
```

### Generalized Meters, Fractional Usage, Fees & Soft/Hard Caps

```ts
// Define a meter (seats, outcomes, compute, storage, API calls, pro services/hours)
const meter = await client.meters.create({
  slug: 'outcomes',
  displayName: 'Resolved Outcomes',
  unit: 'outcome',
  aggregation: 'SUM',
});

// Record fractional usage (exact micro-units on the server: 0.1 has zero float drift)
const recorded = await client.meters.record({
  meterSlug: meter.slug,
  occurredAt: new Date().toISOString(),
  quantity: '0.1',
  description: 'Partial automated resolution',
});

// Void a submitted meter event if needed
await client.meters.voidEvent(org.id, recorded.id, { reason: 'Duplicate submission' });

// Recurring base / flat fees and meter-scoped caps
await client.fees.create(org.id, {
  kind: 'BASE_FEE',
  cadence: 'MONTHLY',
  sku: 'platform:base',
  name: 'Platform Base Fee',
  amountCents: '4900',
});
const check = await client.caps.checkOrg('outcomes', { additionalQuantity: '0.5' });
```

### Billing Submission Targets (CSV, HTTP API, Stripe)

```ts
const target = await client.billingTargets.create({
  name: 'Finance CSV Export',
  type: 'CSV_TEMPLATE',
  cadence: 'MONTHLY',
  orgId: org.id,
  config: {
    type: 'CSV_TEMPLATE',
    delimiter: ',',
    includeHeader: true,
    columns: [
      { header: 'SKU', source: 'sku' },
      { header: 'Qty', source: 'quantityDecimal' },
      { header: 'Amount', source: 'totalCents', transform: 'CENTS_TO_DECIMAL' },
    ],
  },
});

const preview = await client.billingTargets.preview(target.id, {
  orgId: org.id,
  from: '2026-06-01T00:00:00Z',
  to: '2026-07-01T00:00:00Z',
});
const submission = await client.billingTargets.submit(target.id, {
  orgId: org.id,
  from: '2026-06-01T00:00:00Z',
  to: '2026-07-01T00:00:00Z',
});
const csv = await client.billingTargets.downloadSubmissionCsv(submission.id);
```

### Webhook Signature Verification

```ts
import { parseTokenSvcWebhookEvent, verifyTokenSvcWebhook } from '@redbricksoftware/token-svc-sdk/webhooks';

const result = verifyTokenSvcWebhook({
  rawBody, // exact raw UTF-8 string or Buffer (do NOT re-stringify parsed JSON)
  headers: req.headers,
  secret: process.env.TOKEN_SVC_WEBHOOK_SECRET!,
  // headerPrefix: 'X-TokenSvc', // matches WEBHOOK_HEADER_PREFIX on token-svc
  // toleranceSec: 300,
  // allowLegacyV1: true,
});
if (!result.valid) {
  throw new Error(`Invalid webhook signature: ${result.reason}`);
}
const event = parseTokenSvcWebhookEvent(rawBody);
if (event.eventType === 'meter.hard_cap_reached') {
  console.log(event.meterSlug, event.usedDecimal, event.limitDecimal);
}
```

## Quick Start — Browser-Safe Types

```ts
import { BillingModeENUM, PricingModelENUM, type CreditVerdictDTO, type MeterDTO } from '@redbricksoftware/token-svc-sdk/types';
```

## Quick Start — Reverse Proxy (Never Expose Admin Keys to Browsers)

### Express / NestJS / Fastify (raw)

```ts
import { createNodeProxyHandler } from '@redbricksoftware/token-svc-sdk/proxy';

app.use(
  '/admin/token-svc',
  requireAdmin, // your auth/RBAC middleware
  createNodeProxyHandler({
    baseUrl: process.env.TOKEN_SVC_URL!,
    apiKey: process.env.TOKEN_SVC_ADMIN_KEY!,
    stripPrefix: '/admin/token-svc',
  }),
);
```

### Next.js App Router / Remix / Hono / Edge

```ts
import { createFetchProxyHandler } from '@redbricksoftware/token-svc-sdk/proxy';

const proxy = createFetchProxyHandler({
  baseUrl: process.env.TOKEN_SVC_URL!,
  apiKey: process.env.TOKEN_SVC_ADMIN_KEY!,
  stripPrefix: '/api/token-svc',
});

export async function GET(req: Request) {
  await requireAdmin(req);
  return proxy(req);
}
export { GET as POST, GET as PUT, GET as PATCH, GET as DELETE };
```

## Development

```bash
npm install
npm run typecheck
npm run lint
npm test
npm run check:dist
```

## License

[MIT](./LICENSE)
