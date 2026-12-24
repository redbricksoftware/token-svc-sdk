# `@redbricksoftware/token-svc-sdk`

Zero-dependency TypeScript SDK, pure wire types/enums, and server reverse-proxy helpers for [`@redbricksoftware/token-svc`](https://github.com/redbricksoftware/token-svc).

- **Zero runtime dependencies** and **zero peer dependencies** (no NestJS, TypeORM, or `class-validator`).
- **MIT licensed**, npmjs-ready.
- **Three clean subpath exports:**
  - `@redbricksoftware/token-svc-sdk` — pure TS wire types, enums, `TokenSvcApiError`, and native-`fetch` `TokenSvcClient` (`createTokenSvcClient`).
  - `@redbricksoftware/token-svc-sdk/types` — pure types & enums only (zero runtime client code, safe for browser bundles like `@redbricksoftware/token-svc-ui`).
  - `@redbricksoftware/token-svc-sdk/proxy` — drop-in authenticated reverse-proxy handlers for both Web Fetch (`Request => Response`) and Node.js (`IncomingMessage/ServerResponse`).

## Companion Repositories

- Service (Docker + GitHub): [`@redbricksoftware/token-svc`](https://github.com/redbricksoftware/token-svc)
- React Admin UI & hooks: [`@redbricksoftware/token-svc-ui`](https://github.com/redbricksoftware/token-svc-ui)

## Documentation

- [STANDALONE.md](./STANDALONE.md) — architecture, subpath exports, security contract, and proxy details.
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
});

const org = await client.orgs.create({ name: 'Acme', currency: 'USD' });

try {
  await client.usage.recordAdmin({
    orgId: org.id,
    name: 'chat-completion',
    occurredAt: new Date().toISOString(),
    llm: 'anthropic',
    model: 'claude-sonnet-5-6',
    inputTokens: '1200',
    outputTokens: '300',
  });
} catch (err) {
  if (err instanceof TokenSvcApiError) {
    console.error(err.status, err.code, err.message);
  }
  throw err;
}
```

## Quick Start — Browser-Safe Types

```ts
import { BillingModeENUM, type CreditVerdictDTO, type OrgRowDTO } from '@redbricksoftware/token-svc-sdk/types';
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
