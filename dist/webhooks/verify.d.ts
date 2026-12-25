import type { TokenSvcWebhookEventDTO } from '../types/dtos.js';
export type WebhookHeadersInput = Headers | Record<string, string | string[] | undefined>;
export interface VerifyTokenSvcWebhookInput {
    /** Exact raw UTF-8 body string or Buffer received on the wire (do NOT re-stringify parsed JSON). */
    rawBody: string | Buffer;
    /** Request headers as Web `Headers` or Node `IncomingHttpHeaders` / plain record. */
    headers: WebhookHeadersInput;
    /** Shared webhook signing secret (or array of candidate secrets for zero-downtime rotation). */
    secret: string | readonly string[];
    /** Configurable header prefix matching `WEBHOOK_HEADER_PREFIX` on token-svc (default `'X-TokenSvc'`). */
    headerPrefix?: string;
    /** Maximum allowed clock skew in seconds for V2 timestamps (default `300`). */
    toleranceSec?: number;
    /** Override current Unix timestamp in seconds (useful for deterministic tests). */
    nowSec?: number;
    /** Allow legacy V1 `<prefix>-Signature` fallback when V2 signature header is absent (default `false`). */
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
export declare function verifyTokenSvcWebhook(input: VerifyTokenSvcWebhookInput): VerifyTokenSvcWebhookResult;
/**
 * Parses a verified raw webhook body into a typed `TokenSvcWebhookEventDTO`
 * discriminated union keyed by `eventType`.
 */
export declare function parseTokenSvcWebhookEvent(rawBody: string | Buffer): TokenSvcWebhookEventDTO;
