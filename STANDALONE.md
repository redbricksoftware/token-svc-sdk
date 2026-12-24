# Standalone Architecture (`@redbricksoftware/token-svc-sdk`)

`@redbricksoftware/token-svc-sdk` consolidates wire types, enums, a zero-dependency native-`fetch` client, and hardened reverse-proxy handlers into a single npmjs-ready package with **zero runtime dependencies** and **zero peer dependencies**.

## Subpath Exports

| Import | Contents | Target Environment |
| --- | --- | --- |
| `@redbricksoftware/token-svc-sdk` | All types, enums, `TokenSvcApiError`, `TokenSvcClient`, `createTokenSvcClient` | Node 20+, Bun, Deno, Edge, Browsers |
| `@redbricksoftware/token-svc-sdk/types` | Pure TypeScript interfaces & runtime enums only (zero HTTP/client code) | Browsers (`token-svc-ui`), shared libs |
| `@redbricksoftware/token-svc-sdk/proxy` | `createFetchProxyHandler`, `createNodeProxyHandler`, `validateAndStripProxyPath` | Node / Express / Nest / Next.js / Edge |

## Auth Header Resolution

- **Client (`createTokenSvcClient`):**
  - `health.healthz()` / `health.readyz()` send **no** auth headers.
  - `usage.record()` (`POST /v1/usage`) prefers `Authorization: Bearer <apiKey>` when `apiKey` starts with `tok_live_`, otherwise falls back to `X-Admin-Key`.
  - All other endpoints prefer `X-Admin-Key: <adminKey>`, falling back to `apiKey` (`Authorization: Bearer` if `tok_live_*`, else `X-Admin-Key`).
  - Dynamic `getHeaders()` is awaited on every request and merged into the outgoing headers.
- **Proxy (`createFetchProxyHandler` / `createNodeProxyHandler`):**
  - Builds a fresh `Headers` instance so inbound browser `Cookie`, `Authorization`, and `X-Admin-Key` headers are **dropped**.
  - Injects the server-side `apiKey` (`Authorization: Bearer` if `tok_live_*`, else `X-Admin-Key`).
  - Strips `stripPrefix`, URL-decodes and POSIX-normalizes dot segments and repeated slashes, rejects malformed percent-encoding with `400`, and blocks `/internal` and `/internal/*` (plus any custom `blockedPrefixes`) with `403`.
  - Copies only safe response headers (`content-type`, `content-disposition`, `location`, `x-request-id`, `retry-after`).
  - Maps timeouts to `504`, network failures to `502`, upstream `503` to `503`, and other `5xx` to `502`.

## Contract with `@redbricksoftware/token-svc`

`@redbricksoftware/token-svc` owns all NestJS `@nestjs/swagger` / `class-validator` / `class-transformer` decorators and TypeORM entities. Its DTO classes `implements` the plain TypeScript interfaces exported by `@redbricksoftware/token-svc-sdk/types`, pinning the wire contract at compile time without pulling framework dependencies into the SDK or browser bundles.

## `dist/` Contract

`dist/` is committed for GitHub-URL consumers and verified in CI via:

```bash
npm run check:dist
```
