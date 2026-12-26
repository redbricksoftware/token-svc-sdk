import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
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

export type VerifyTokenSvcWebhookResult =
  | { valid: true; version: 'v2' | 'v1'; eventId: string | null; timestamp: number | null }
  | { valid: false; reason: string };

function signHmacSha256(body: string, secret: string): string {
  const hex = createHmac('sha256', secret).update(body, 'utf8').digest('hex');
  return `sha256=${hex}`;
}

function safeCompareSignature(provided: string, expected: string): boolean {
  const a = createHash('sha256').update(provided, 'utf8').digest();
  const b = createHash('sha256').update(expected, 'utf8').digest();
  return timingSafeEqual(a, b);
}

function getHeader(headers: WebhookHeadersInput, name: string): string | undefined {
  const target = name.toLowerCase();
  if (typeof Headers !== 'undefined' && headers instanceof Headers) {
    return headers.get(target) ?? undefined;
  }
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === target) {
      if (Array.isArray(v)) return v[0];
      return v;
    }
  }
  return undefined;
}

/**
 * Verifies outbound webhook HMAC-SHA256 signatures emitted by `token-svc`.
 *
 * Supports V2 (`<prefix>-Signature-V2` over `"v2.<timestamp>.<eventId>.<body>"`
 * with replay-tolerance validation) and optional legacy V1 fallback
 * (`<prefix>-Signature` over `"<body>"`). Uses double-HMAC SHA-256 comparison
 * with `timingSafeEqual` to avoid length-dependent timing leaks.
 */
function verifyWithSingleSecret(input: VerifyTokenSvcWebhookInput, secret: string): VerifyTokenSvcWebhookResult {
  if (typeof input.rawBody !== 'string' && !Buffer.isBuffer(input.rawBody)) {
    return { valid: false, reason: 'invalid rawBody' };
  }
  const rawBody = Buffer.isBuffer(input.rawBody) ? input.rawBody.toString('utf8') : input.rawBody;
  const prefix = input.headerPrefix?.trim() || 'X-TokenSvc';
  const toleranceSec = input.toleranceSec ?? 300;
  if (!Number.isFinite(toleranceSec) || toleranceSec < 0) {
    return { valid: false, reason: 'invalid tolerance' };
  }
  const nowSec = input.nowSec ?? Math.floor(Date.now() / 1000);
  const allowLegacyV1 = input.allowLegacyV1 ?? false;

  const sigV2Header = getHeader(input.headers, `${prefix}-Signature-V2`);
  const sigV2 = sigV2Header?.trim();
  const tsRaw = getHeader(input.headers, `${prefix}-Timestamp`)?.trim();
  const eventId = getHeader(input.headers, `${prefix}-Event-Id`)?.trim() || null;

  if (sigV2Header !== undefined) {
    if (!sigV2) {
      return { valid: false, reason: 'empty v2 signature' };
    }
    if (!tsRaw || !/^\d+$/.test(tsRaw)) {
      return { valid: false, reason: 'missing or invalid timestamp' };
    }
    if (!eventId) {
      return { valid: false, reason: 'missing event id' };
    }
    const timestamp = Number(tsRaw);
    if (!Number.isSafeInteger(timestamp)) {
      return { valid: false, reason: 'invalid timestamp' };
    }
    if (Math.abs(nowSec - timestamp) > toleranceSec) {
      return { valid: false, reason: 'timestamp outside tolerance' };
    }

    const expected = signHmacSha256(`v2.${tsRaw}.${eventId}.${rawBody}`, secret);
    if (!safeCompareSignature(sigV2, expected)) {
      return { valid: false, reason: 'invalid signature' };
    }
    return { valid: true, version: 'v2', eventId, timestamp };
  }

  if (!allowLegacyV1) {
    return { valid: false, reason: 'missing v2 signature' };
  }

  const sigV1 = getHeader(input.headers, `${prefix}-Signature`)?.trim();
  if (!sigV1) {
    return { valid: false, reason: 'missing signature' };
  }

  const expected = signHmacSha256(rawBody, secret);
  if (!safeCompareSignature(sigV1, expected)) {
    return { valid: false, reason: 'invalid signature' };
  }

  const parsedTs = tsRaw && /^\d+$/.test(tsRaw) && Number.isSafeInteger(Number(tsRaw)) ? Number(tsRaw) : null;
  return { valid: true, version: 'v1', eventId, timestamp: parsedTs };
}

export function verifyTokenSvcWebhook(input: VerifyTokenSvcWebhookInput): VerifyTokenSvcWebhookResult {
  const candidates = (Array.isArray(input.secret) ? input.secret : [input.secret]).filter(
    (s): s is string => typeof s === 'string' && s.length > 0,
  );
  if (candidates.length === 0) {
    return { valid: false, reason: 'missing secret' };
  }

  let lastFailure: VerifyTokenSvcWebhookResult = { valid: false, reason: 'invalid signature' };
  for (const secret of candidates) {
    const result = verifyWithSingleSecret(input, secret);
    if (result.valid) {
      return result;
    }
    lastFailure = result;
  }
  return lastFailure;
}

/**
 * Parses a verified raw webhook body into a typed `TokenSvcWebhookEventDTO`
 * discriminated union keyed by `eventType`.
 */
export function parseTokenSvcWebhookEvent(rawBody: string | Buffer): TokenSvcWebhookEventDTO {
  const text = Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : rawBody;
  const parsed: unknown = JSON.parse(text);
  if (!parsed || typeof parsed !== 'object' || typeof (parsed as { eventType?: unknown }).eventType !== 'string') {
    throw new Error('Invalid token-svc webhook payload: missing string eventType');
  }
  return parsed as TokenSvcWebhookEventDTO;
}
