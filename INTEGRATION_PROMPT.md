# Integration Prompt — `@redbricksoftware/token-svc-sdk`

Copy and paste the prompt below into an AI coding agent in your consuming repository:

```text
Integrate `@redbricksoftware/token-svc-sdk` into this project to communicate with
`@redbricksoftware/token-svc`. Read `README.md` and `STANDALONE.md` in
`token-svc-sdk` first, then complete these steps:

1. Install `@redbricksoftware/token-svc-sdk` (zero runtime/peer dependencies):
   - From npm (once published) or `github:redbricksoftware/token-svc-sdk`.

2. Backend client calls:
   - Use `createTokenSvcClient({ baseUrl, adminKey, apiKey })` from
     `@redbricksoftware/token-svc-sdk` for server-side org management, API keys,
     catalog/pricing, usage recording, credit checks/reservations, and exports.
   - Catch `TokenSvcApiError` for structured HTTP status/code/field handling.

3. Browser-safe types:
   - In frontend code, import ONLY from `@redbricksoftware/token-svc-sdk/types`.
   - Never expose `tok_admin_*` keys to the browser.

4. Reverse proxy (when hosting `@redbricksoftware/token-svc-ui` or browser calls):
   - Mount `createNodeProxyHandler` (Express/NestJS/Fastify) or
     `createFetchProxyHandler` (Next.js App Router/Remix/Hono/Edge) from
     `@redbricksoftware/token-svc-sdk/proxy` BEHIND your own auth/admin guard.
   - Configure `baseUrl`, server-side `apiKey`, and `stripPrefix`.

5. Verify:
   - Confirm unauthenticated proxy requests are rejected by your auth guard.
   - Confirm `/internal/*` (including encoded `../internal`) returns 403.
   - Run typecheck and tests.
```
