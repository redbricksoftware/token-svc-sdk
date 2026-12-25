export type PathGuardResult =
  | { ok: true; path: string }
  | { ok: false; status: 400 | 403; message: string };

const DEFAULT_BLOCKED_PREFIXES = ['/internal'];

/**
 * Pure POSIX-style path normalization so this module runs identically in Node
 * and Edge runtimes (no `node:path` import required).
 */
function normalizePosixPath(input: string): string {
  const isAbs = input.startsWith('/');
  const segments: string[] = [];
  for (const part of input.split('/')) {
    if (part === '' || part === '.') continue;
    if (part === '..') {
      if (segments.length > 0) segments.pop();
      continue;
    }
    segments.push(part);
  }
  const joined = segments.join('/');
  return isAbs ? `/${joined}` : joined || '/';
}

/**
 * Strips an optional mount prefix, decodes percent-encoding, normalizes dot
 * segments and repeated slashes, and blocks internal-only prefixes (default:
 * `/internal` and `/internal/*`) with 403.
 */
export function validateAndStripProxyPath(
  rawPathname: string,
  stripPrefix?: string,
  blockedPrefixes: readonly string[] = DEFAULT_BLOCKED_PREFIXES,
): PathGuardResult {
  let stripped = rawPathname;
  if (stripPrefix) {
    const normalizedPrefix = stripPrefix.replace(/\/+$/, '');
    if (normalizedPrefix && (stripped === normalizedPrefix || stripped.startsWith(`${normalizedPrefix}/`))) {
      stripped = stripped.slice(normalizedPrefix.length);
    }
  }
  if (!stripped || !stripped.startsWith('/')) {
    stripped = stripped ? `/${stripped}` : '/';
  }

  let decoded: string;
  try {
    decoded = decodeURIComponent(stripped);
  } catch {
    return { ok: false, status: 400, message: 'malformed path encoding' };
  }

  const normalized = normalizePosixPath(decoded);
  for (const rawBlocked of blockedPrefixes) {
    const blocked = rawBlocked.replace(/\/+$/, '') || '/';
    if (normalized === blocked || normalized.startsWith(`${blocked}/`)) {
      return { ok: false, status: 403, message: 'internal paths are not proxied' };
    }
  }

  return { ok: true, path: normalized };
}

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
  /** Optional fetch implementation override (useful for tests). */
  fetch?: typeof globalThis.fetch;
}

const STREAMING_PATH_PATTERNS: readonly RegExp[] = [
  /^\/v1\/admin\/ai\/chat$/,
  /^\/v1\/ai\/chat$/,
  /^\/v1\/mcp(\/|$)/,
  /^\/v1\/admin\/organizations\/[^/]+\/exports\/[^/]+\.csv$/,
  /^\/v1\/admin\/organizations\/[^/]+\/usage\.csv$/,
];

/** Returns true for long-lived chunked/SSE routes (AI chat, MCP, CSV streams). */
export function isStreamingProxyPath(path: string): boolean {
  return STREAMING_PATH_PATTERNS.some((re) => re.test(path));
}

export function applyUpstreamAuth(headers: Headers, apiKey: string): void {
  if (apiKey.startsWith('tok_live_')) {
    headers.set('Authorization', `Bearer ${apiKey}`);
  } else {
    headers.set('X-Admin-Key', apiKey);
  }
}
