import { ValidationOptions } from 'class-validator';
export interface IsPublicUrlOptions extends ValidationOptions {
    /**
     * Allowed URL schemes (without the colon). Defaults to ['https'].
     * Pass ['http', 'https'] for self-hosted services (e.g. Ollama).
     */
    protocols?: string[];
}
/** The check behind `@IsPublicUrl`, for validators that inspect nested values themselves. */
export declare function isPublicUrlLiteral(v: unknown, protocols?: readonly string[]): boolean;
/**
 * DTO-layer defense: rejects non-http(s) schemes, embedded credentials, the
 * 'localhost' hostname family, and literal private/loopback IP hosts
 * (RFC-1918, loopback, IMDS, etc.) — including decimal/hex/octal/dotted-mixed
 * numeric encodings of those IPs, which `new URL()` does not canonicalize.
 *
 * This is a SYNCHRONOUS validator — it cannot do DNS resolution. It only
 * blocks literal IP addresses (and the loopback hostname). For DNS-based SSRF
 * protection, the runtime must also call assertPublicUrlAsync() at the point
 * of outbound fetch.
 *
 * Usage:
 *   @IsPublicUrl()                              // https-only (default)
 *   @IsPublicUrl({ protocols: ['http','https']}) // http allowed (self-hosted)
 *
 * Audit ref: 2026-05-29-shared-dto-findings.md HIGH-1 (G9)
 */
export declare function IsPublicUrl(opts?: IsPublicUrlOptions): (object: object, propertyName: string) => void;
