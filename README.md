# @redbricksoftware/token-svc-shared-dto

Standalone TypeScript DTOs, enums, URL/SSRF validators, and webhook HMAC helpers shared between [`@redbricksoftware/token-svc`](https://github.com/redbricksoftware/token-svc), [`@redbricksoftware/token-svc-ui`](https://github.com/redbricksoftware/token-svc-ui), and any consuming application.

## Install

```bash
npm install github:redbricksoftware/token-svc-shared-dto
```

## Documentation

- **[STANDALONE.md](./STANDALONE.md)** — Complete guide to using this package in Node.js backends (NestJS/Express/Fastify) and browser frontends without pulling server dependencies into client bundles.
- **[INTEGRATION_PROMPT.md](./INTEGRATION_PROMPT.md)** — Copy-paste prompt for an AI coding agent to integrate this package (along with `token-svc` and/or `token-svc-ui`) into your project.

## Subpath Exports

| Import path | Contents | Environment |
|---|---|---|
| `@redbricksoftware/token-svc-shared-dto` | Full barrel (DTOs, enums, network, validators) | Node.js only |
| `@redbricksoftware/token-svc-shared-dto/token-svc/*` | Request/response DTOs (`org.dto`, `usageEvent.dto`, `creditCheck.dto`, etc.) | Node.js (runtime or types) / Browser (`import type` only) |
| `@redbricksoftware/token-svc-shared-dto/enums/*` | Enums (`TokenApiKeyScopeENUM`, `BillingModeENUM`, etc.) | Node.js & Browser |
| `@redbricksoftware/token-svc-shared-dto/network` | `signWebhookBody`, `verifyWebhookSignature`, `assertPublicUrlAsync`, `isBlockedIp` | Node.js only |
| `@redbricksoftware/token-svc-shared-dto/validators/*` | `@IsPublicUrl()` class-validator decorator | Node.js only |

## Development

```bash
npm install
npm run typecheck
npm run buildProd
npm run lint
```

> `dist/` is committed so `github:redbricksoftware/token-svc-shared-dto` installs ready-to-use compiled JS and `.d.ts` files.

## License

[MIT](./LICENSE)
