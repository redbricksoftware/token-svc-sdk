# Integration Prompt — `@redbricksoftware/token-svc-sdk`

Copy and paste the prompt below into an AI coding agent in your consuming repository:

```text
Integrate `@redbricksoftware/token-svc-sdk` into this project to communicate with
`@redbricksoftware/token-svc` (usage-based metering, rating, credit/cap ledger,
and billing-submission platform). Read `README.md` and `STANDALONE.md` in
`token-svc-sdk` first, then complete these steps:

1. Install `@redbricksoftware/token-svc-sdk` (zero runtime/peer dependencies):
   - From npm (once published) or `github:redbricksoftware/token-svc-sdk`.

2. Backend client calls:
   - Use `createTokenSvcClient({ baseUrl, adminKey, apiKey, maxRetries, retryBaseDelayMs })`
     from `@redbricksoftware/token-svc-sdk` for server-side org management, API keys,
     catalog/pricing, token usage & batch recording (`usage`), credit policies,
     rate cards & reconciliation (`credit` / `budget`), generalized meters &
     fractional usage (`meters`, including `voidEvent`), recurring fees (`fees`),
     meter/dimension caps (`caps`, including `checkOrg`), legacy exports (`exports`),
     and pluggable billing submission targets (`billingTargets`, including
     `preview`, `submit`, `downloadSubmissionCsv`, and `replaySubmission`).
   - Catch `TokenSvcApiError` for structured HTTP status/code/field handling.

3. Webhook verification:
   - Use `verifyTokenSvcWebhook({ rawBody, headers, secret, headerPrefix, toleranceSec })`
     from `@redbricksoftware/token-svc-sdk/webhooks` on the exact raw UTF-8 body.

4. Browser-safe types:
   - In frontend code, import ONLY from `@redbricksoftware/token-svc-sdk/types`.
   - Never expose `tok_admin_*` keys to the browser.

5. Reverse proxy (when hosting `@redbricksoftware/token-svc-ui` or browser calls):
   - Mount `createNodeProxyHandler` (Express/NestJS/Fastify, streaming body) or
     `createFetchProxyHandler` (Next.js App Router/Remix/Hono/Edge) from
     `@redbricksoftware/token-svc-sdk/proxy` BEHIND your own auth/admin guard.
   - Configure `baseUrl`, server-side `apiKey`, and segment-boundary `stripPrefix`.

6. Verify:
   - Confirm unauthenticated proxy requests are rejected by your auth guard.
   - Confirm `/internal/*` (including encoded `../internal`) returns 403.
   - Confirm webhook verification rejects tampered bodies and stale timestamps.
   - Run typecheck and tests.
```
