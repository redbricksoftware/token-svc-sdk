export type PathGuardResult = {
    ok: true;
    path: string;
} | {
    ok: false;
    status: 400 | 403;
    message: string;
};
/**
 * Strips an optional mount prefix, iteratively decodes percent-encoding,
 * rejects smuggling characters (`\`, `?`, `#`, ASCII control chars),
 * normalizes dot segments and repeated slashes, and blocks internal-only
 * prefixes (default: `/internal` and `/internal/*`) case-insensitively with 403.
 */
export declare function validateAndStripProxyPath(rawPathname: string, stripPrefix?: string, blockedPrefixes?: readonly string[]): PathGuardResult;
export interface TokenSvcProxyBaseOptions {
    /** Internal base URL of token-svc, e.g. `http://token-svc:3001`. */
    baseUrl: string;
    /**
     * Server-side API key injected into every upstream request.
     * Keys starting with `tok_live_` are sent as `Authorization: Bearer <key>`;
     * all other keys (e.g. `tok_admin_*`) are sent as `X-Admin-Key: <key>`.
     */
    apiKey: string;
    /** Mount prefix to strip from inbound request paths, e.g. `/admin/token-svc`. */
    stripPrefix?: string;
    /** Additional normalized path prefixes to block with 403 (default: `['/internal']`). */
    blockedPrefixes?: readonly string[];
    /** Timeout (ms) for upstream requests (default 15_000). */
    timeoutMs?: number;
    /** Timeout (ms) for streaming AI/MCP/CSV proxy routes (default 120_000). */
    streamTimeoutMs?: number;
    /** Maximum request body size in bytes before returning 413 (default 5 MiB). */
    maxBodyBytes?: number;
    /** Optional fetch implementation override (useful for tests). */
    fetch?: typeof globalThis.fetch;
}
/** Returns true for long-lived chunked/SSE routes (AI chat, MCP, CSV streams). */
export declare function isStreamingProxyPath(path: string): boolean;
export declare function applyUpstreamAuth(headers: Headers, apiKey: string): void;
