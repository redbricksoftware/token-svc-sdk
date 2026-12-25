import type { TokenSvcWebhookEventDTO } from '../types/dtos.js';
import type { WebhookEventTypeENUM } from '../types/enums.js';
import { type WebhookHeadersInput } from './verify.js';
export interface WebhookVerificationMeta {
    version: 'v2' | 'v1';
    eventId: string | null;
    timestamp: number | null;
}
export type WebhookEventForType<K extends WebhookEventTypeENUM> = TokenSvcWebhookEventDTO extends infer U ? U extends {
    eventType: infer E;
} ? K extends E ? U : never : never : never;
export type WebhookHandlerMap = Partial<{
    [K in WebhookEventTypeENUM]: (event: WebhookEventForType<K>, meta: WebhookVerificationMeta) => void | Promise<void>;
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
export type TokenSvcWebhookHandleResult = {
    ok: true;
    event: TokenSvcWebhookEventDTO;
    meta: WebhookVerificationMeta;
    handled: boolean;
} | {
    ok: false;
    status: 400 | 401;
    reason: string;
};
export interface TokenSvcWebhookRouter {
    handle: (input: TokenSvcWebhookHandleInput) => Promise<TokenSvcWebhookHandleResult>;
}
/**
 * Builds a typed webhook verifier and dispatcher for `token-svc` webhooks.
 * Returns `{ ok: false, status: 401, reason }` on signature failure and
 * `{ ok: false, status: 400, reason }` on malformed JSON/payloads.
 */
export declare function createTokenSvcWebhookRouter(options: TokenSvcWebhookRouterOptions): TokenSvcWebhookRouter;
