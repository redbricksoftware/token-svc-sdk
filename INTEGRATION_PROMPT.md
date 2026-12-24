# Agentic Integration Prompt: `@redbricksoftware/token-svc-shared-dto`

Copy and paste the prompt below into your AI coding agent (Claude Code, Cursor, Antigravity, Copilot, etc.) inside your consuming repository.

---

```markdown
Integrate `@redbricksoftware/token-svc-shared-dto` into this repository so our code shares the exact wire types, enums, and webhook verification helpers used by `@redbricksoftware/token-svc` and `@redbricksoftware/token-svc-ui`.

## Goals
1. Install `github:redbricksoftware/token-svc-shared-dto`.
2. Replace any ad-hoc/duplicated types for token usage, organizations, API keys, LLM/model catalog, credits, or billing exports with imports from `@redbricksoftware/token-svc-shared-dto`.
3. If this project receives webhooks from `token-svc`, verify signatures using `verifyWebhookSignature` and `parseWebhookTimestamp` from `@redbricksoftware/token-svc-shared-dto/network` against the raw HTTP request body (do NOT re-serialize parsed JSON).
4. Enforce bundle safety:
   - In **browser/frontend** files, NEVER import from the root barrel `@redbricksoftware/token-svc-shared-dto`. Always use `import type` from subpath exports (`@redbricksoftware/token-svc-shared-dto/token-svc/<file>`) and value imports only from `@redbricksoftware/token-svc-shared-dto/enums/<file>`.
   - In **Node.js backend** files, subpath imports or the root barrel are both fine. Install optional peer deps (`@nestjs/common`, `@nestjs/swagger`, `class-validator`, `class-transformer`, `reflect-metadata`) ONLY if using DTO classes at runtime for validation or OpenAPI decorators.
5. Respect the BigInt-string wire convention:
   - Token counts, cents, and micro-credits are decimal strings on the wire. Parse/compute with `BigInt(...)`, never floats or `Number(...)`.

## Steps to Execute
1. Detect whether this repo is a backend (Node/NestJS/Express/Fastify), frontend (React/Vite/Next), or monorepo.
2. Run `npm install github:redbricksoftware/token-svc-shared-dto` (or pnpm/yarn equivalent).
3. If this is a frontend or uses ESLint, add a `no-restricted-imports` rule blocking the root barrel `@redbricksoftware/token-svc-shared-dto` and `/dist` paths in client code.
4. Wire or replace existing token-tracking types, request/response payloads, and (if applicable) webhook signature verification helpers.
   - Check the webhook header prefix configured on `token-svc` (`WEBHOOK_HEADER_PREFIX`, default `X-TokenSvc`).
   - Verify `V2` canonical format: `v2.<timestamp>.<eventId>.<rawBody>`, reject timestamps older/newer than 5 minutes, and deduplicate by `<prefix>-Event-Id`.
5. Run typecheck, lint, build, and tests to confirm everything passes cleanly.
6. Summarize every file changed and list any remaining manual steps (env vars, secrets, webhook URL registration).
```
