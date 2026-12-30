# Standalone Architecture (`@redbricksoftware/token-svc-sdk`)

`@redbricksoftware/token-svc-sdk` consolidates wire types, enums, a zero-dependency native-`fetch` client, hardened streaming reverse-proxy handlers, and webhook verification into a single npmjs-ready package with **zero runtime dependencies** and **zero peer dependencies**.

## Subpath Exports

| Import | Contents | Target Environment |
| --- | --- | --- |
| `@redbricksoftware/token-svc-sdk` | All types, enums, `TokenSvcApiError`, `TokenSvcClient`, `createTokenSvcClient`, `TokenSvcMeterBatcher`, `verifyTokenSvcWebhook`, `createTokenSvcWebhookRouter` | Node 20+, Bun, Deno, Edge |
| `@redbricksoftware/token-svc-sdk/types` | Pure TypeScript interfaces & runtime enums only (zero HTTP/client code) | Browsers (`token-svc-ui`), shared libs |
| `@redbricksoftware/token-svc-sdk/proxy` | `createFetchProxyHandler`, `createNodeProxyHandler`, `validateAndStripProxyPath` | Node / Express / Nest / Next.js / Edge |
| `@redbricksoftware/token-svc-sdk/webhooks` | `verifyTokenSvcWebhook` (single or rotated secret array) + `parseTokenSvcWebhookEvent` + `createTokenSvcWebhookRouter` | Node 20+ (uses `node:crypto`) |

## Client Namespaces (`createTokenSvcClient`)

| Namespace | Capabilities |
| --- | --- |
| `health` | `healthz`, `readyz` (unauthenticated) |
| `orgs` | Org CRUD, pagination, webhooks config (`alertEventFilter`), `listWebhookDeliveries`, `replayWebhookDelivery`, `testWebhook` |
| `apiKeys` | Create, list, revoke org API keys |
| `catalog` | LLMs, models, price history, set model prices |
| `usage` | `record`, `recordBatch`, `recordAdmin`, `recordAdminBatch`, rollups, breakdown, `getByMetadata`, cross-org summary |
| `budget` | `getBalance` (org key), `estimate` (org key), policy CRUD, `setMetering`, `listGrants`, grants, reservations (`reserve`/`consume`/`release`/`extend`) |
| `credit` | Credit peg get/set, credit rate card CRUD/publish/retire/margin readout, public rate cards, reconciliation |
| `meters` | Meter CRUD, rate cards (CRUD/publish/retire/simulate with free-tier & min/max terms), `record`/`recordBatch`/`recordAdmin`/`recordAdminBatch`, `listOrgEvents`, `voidEvent`, `getOrgRatingSummary`, `orgMeterBreakdown`, `crossOrgRatingSummary` |
| `plans` | Reusable Plan CRUD, org plan assignment (`getForOrg`, `assignToOrg`, `unassignFromOrg`), `getOrgEntitlements` |
| `entitlements` | Org-key self-service: `get`, `hasFeature`, `meterUsageSummary`, `meterUsageBreakdown` |
| `fees` | Org `BASE_FEE` / `FLAT_FEE` schedule CRUD |
| `caps` | Org meter/dimension cap CRUD, `check` (admin), `checkOrg` (org key) |
| `billingTargets` | Target CRUD, `preview`, `submit`, `listSubmissions` (cursor-paginated), `downloadSubmissionCsv`, `replaySubmission` |
| `exports` | List/trigger legacy billing exports, create signed CSV download URLs |

## Opt-In Retries & Backoff

Retries are **disabled by default** (`maxRetries: 0`). When enabled:

- Set `maxRetries` (attempts after the initial call) and optional `retryBaseDelayMs` (default `250`).
- Retries only transient failures (`429`, `502`, `503`, `504`, or network errors).
- Honors the `Retry-After` response header (seconds or HTTP date) when present; otherwise uses exponential backoff with jitter capped at `30_000 ms`.
- Only retries **safe HTTP methods** (`GET`/`HEAD`/`OPTIONS`) or mutating requests that carry an explicit `idempotencyKey`.

## Auth Header Resolution

- **Client (`createTokenSvcClient`):**
  - `health.healthz()` / `health.readyz()` send **no** auth headers.
  - Org-scoped endpoints (`usage.record`, `usage.recordBatch`, `meters.record`, `meters.recordBatch`, `caps.checkOrg`, `budget.getBalance`, `budget.estimate`) prefer `Authorization: Bearer <apiKey>` when `apiKey` starts with `tok_live_`, otherwise fall back to `X-Admin-Key`.
  - Admin endpoints prefer `X-Admin-Key: <adminKey>`, falling back to `apiKey`.
  - Dynamic `getHeaders()` is awaited on every request and merged into outgoing headers.
- **Proxy (`createFetchProxyHandler` / `createNodeProxyHandler`):**
  - Builds a fresh `Headers` instance so inbound browser `Cookie`, `Authorization`, and `X-Admin-Key` headers are **dropped**.
  - Injects the server-side `apiKey` (`Authorization: Bearer` if `tok_live_*`, else `X-Admin-Key`).
  - `stripPrefix` enforces **segment boundaries** (e.g., `/admin` does not strip `/admin2`).
  - URL-decodes and POSIX-normalizes dot segments and repeated slashes, rejects malformed percent-encoding with `400`, and blocks `/internal` and `/internal/*` (plus custom `blockedPrefixes`) with `403`.
  - `node-proxy` streams `upstream.body` directly via `Readable.fromWeb` + `pipeline` (falling back to `arrayBuffer` if `body` is `null`).
  - Copies only safe response headers (`content-type`, `content-disposition`, `location`, `x-request-id`, `retry-after`).
  - Maps timeouts to `504`, network failures to `502`, upstream `503` to `503`, and other `5xx` to `502`.

## Contract with `@redbricksoftware/token-svc`

`@redbricksoftware/token-svc` owns all NestJS `@nestjs/swagger` / `class-validator` / `class-transformer` decorators and TypeORM entities. Its DTO classes `implements` the plain TypeScript interfaces exported by `@redbricksoftware/token-svc-sdk/types`, pinning the wire contract at compile time without pulling framework dependencies into the SDK or browser bundles.

## `dist/` Contract

`dist/` is committed for GitHub-URL consumers and verified in CI via:

```bash
npm run check:dist
```
