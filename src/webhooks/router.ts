import type { TokenSvcWebhookEventDTO } from '../types/dtos.js';
import type { WebhookEventTypeENUM } from '../types/enums.js';
import {
  parseTokenSvcWebhookEvent,
  verifyTokenSvcWebhook,
  type WebhookHeadersInput,
} from './verify.js';

export interface WebhookVerificationMeta {
  version: 'v2' | 'v1';
  eventId: string | null;
  timestamp: number | null;
}

export type WebhookEventForType<K extends WebhookEventTypeENUM> = TokenSvcWebhookEventDTO extends infer U
  ? U extends { eventType: infer E }
    ? K extends E
      ? U
      : never
    : never
  : never;

export type WebhookHandlerMap = Partial<{
  [K in WebhookEventTypeENUM]: (
    event: WebhookEventForType<K>,
    meta: WebhookVerificationMeta,
  ) => void | Promise<void>;
}>;

export interface TokenSvcWebhookRouterOptions {
  /** Shared signing secret (or array of candidate secrets for zero-downtime rotation). */
  secret: string | readonly string[];
  headerPrefix?: string;
  toleranceSec?: number;
  allowLegacyV1?: boolean;
  /** Event-specific typed handlers keyed by `WebhookEventTypeENUM`. */
  handlers?: WebhookHandlerMap;
  /** Optional catch-all handler invoked after any matching event-specific handler. */
  onAny?: (event: TokenSvcWebhookEventDTO, meta: WebhookVerificationMeta) => void | Promise<void>;
}

export interface TokenSvcWebhookHandleInput {
  rawBody: string | Buffer;
  headers: WebhookHeadersInput;
  nowSec?: number;
}

export type TokenSvcWebhookHandleResult =
  | { ok: true; event: TokenSvcWebhookEventDTO; meta: WebhookVerificationMeta; handled: boolean }
  | { ok: false; status: 400 | 401; reason: string };

export interface TokenSvcWebhookRouter {
  handle: (input: TokenSvcWebhookHandleInput) => Promise<TokenSvcWebhookHandleResult>;
}

/**
 * Builds a typed webhook verifier and dispatcher for `token-svc` webhooks.
 * Returns `{ ok: false, status: 401, reason }` on signature failure and
 * `{ ok: false, status: 400, reason }` on malformed JSON/payloads.
 */
export function createTokenSvcWebhookRouter(options: TokenSvcWebhookRouterOptions): TokenSvcWebhookRouter {
  return {
    async handle(input: TokenSvcWebhookHandleInput): Promise<TokenSvcWebhookHandleResult> {
      const verification = verifyTokenSvcWebhook({
        rawBody: input.rawBody,
        headers: input.headers,
        secret: options.secret,
        headerPrefix: options.headerPrefix,
        toleranceSec: options.toleranceSec,
        allowLegacyV1: options.allowLegacyV1,
        nowSec: input.nowSec,
      });

      if (!verification.valid) {
        return { ok: false, status: 401, reason: verification.reason };
      }

      let event: TokenSvcWebhookEventDTO;
      try {
        event = parseTokenSvcWebhookEvent(input.rawBody);
      } catch (err) {
        return {
          ok: false,
          status: 400,
          reason: err instanceof Error ? err.message : 'invalid webhook payload',
        };
      }

      const meta: WebhookVerificationMeta = {
        version: verification.version,
        eventId: verification.eventId,
        timestamp: verification.timestamp,
      };

      let handled = false;
      const rawHandler =
        options.handlers && Object.prototype.hasOwnProperty.call(options.handlers, event.eventType)
          ? options.handlers[event.eventType]
          : undefined;
      const handler =
        typeof rawHandler === 'function'
          ? (rawHandler as (evt: TokenSvcWebhookEventDTO, m: WebhookVerificationMeta) => void | Promise<void>)
          : undefined;
      if (handler) {
        await handler(event, meta);
        handled = true;
      }
      if (options.onAny) {
        await options.onAny(event, meta);
        handled = true;
      }

      return { ok: true, event, meta, handled };
    },
  };
}
