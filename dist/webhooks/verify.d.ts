import type { TokenSvcWebhookEventDTO } from '../types/dtos.js';
export type WebhookHeadersInput = Headers | Record<string, string | string[] | undefined>;
export interface VerifyTokenSvcWebhookInput {
    /** Exact raw UTF-8 body string or Buffer received on the wire (do NOT re-stringify parsed JSON). */
    rawBody: string | Buffer;
    /** Request headers as Web `Headers` or Node `IncomingHttpHeaders` / plain record. */
    headers: WebhookHeadersInput;
    /** Shared webhook signing secret configured for the organization. */
    secret: string;
    /** Configurable header prefix matching `WEBHOOK_HEADER_PREFIX` on token-svc (default `'X-TokenSvc'`). */
    headerPrefix?: string;
    /** Maximum allowed clock skew in seconds for V2 timestamps (default `300`). */
    toleranceSec?: number;
    /** Override current Unix timestamp in seconds (useful for deterministic tests). */
    nowSec?: number;
    /** Allow legacy V1 `<prefix>-Signature` fallback when V2 signature header is absent (default `true`). */
    allowLegacyV1?: boolean;
}
export type VerifyTokenSvcWebhookResult = {
    valid: true;
    version: 'v2' | 'v1';
    eventId: string | null;
    timestamp: number | null;
} | {
    valid: false;
    reason: string;
};
/**
 * Verifies outbound webhook HMAC-SHA256 signatures emitted by `token-svc`.
 *
 * Supports V2 (`<prefix>-Signature-V2` over `"v2.<timestamp>.<eventId>.<body>"`
 * with replay-tolerance validation) and optional legacy V1 fallback
 * (`<prefix>-Signature` over `"<body>"`). Uses double-HMAC SHA-256 comparison
 * with `timingSafeEqual` to avoid length-dependent timing leaks.
 */
export declare function verifyTokenSvcWebhook(input: VerifyTokenSvcWebhookInput): VerifyTokenSvcWebhookResult;
/**
 * Parses a verified raw webhook body into a typed `TokenSvcWebhookEventDTO`
 * discriminated union keyed by `eventType`.
 */
export declare function parseTokenSvcWebhookEvent(rawBody: string | Buffer): TokenSvcWebhookEventDTO;
