export type PathGuardResult =
  | { ok: true; path: string }
  | { ok: false; status: 400 | 403; message: string };

const DEFAULT_BLOCKED_PREFIXES = ['/internal'];
const INVALID_PATH_LITERAL_CHARS_RE = /[\\?#]/;
const MAX_DECODE_ROUNDS = 5;

function hasInvalidPathChars(value: string): boolean {
  if (INVALID_PATH_LITERAL_CHARS_RE.test(value)) {
    return true;
  }
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) {
      return true;
    }
  }
  return false;
}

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
 * Strips an optional mount prefix, iteratively decodes percent-encoding,
 * rejects smuggling characters (`\`, `?`, `#`, ASCII control chars),
 * normalizes dot segments and repeated slashes, and blocks internal-only
 * prefixes (default: `/internal` and `/internal/*`) case-insensitively with 403.
 */
export function validateAndStripProxyPath(
  rawPathname: string,
  stripPrefix?: string,
  blockedPrefixes: readonly string[] = DEFAULT_BLOCKED_PREFIXES,
): PathGuardResult {
  if (hasInvalidPathChars(rawPathname)) {
    return { ok: false, status: 400, message: 'invalid characters in proxy path' };
  }

  let decoded = rawPathname.startsWith('/') ? rawPathname : `/${rawPathname}`;
  for (let round = 0; round < MAX_DECODE_ROUNDS; round++) {
    let next: string;
    try {
      next = decodeURIComponent(decoded);
    } catch {
      return { ok: false, status: 400, message: 'malformed path encoding' };
    }
    if (next === decoded) break;
    decoded = next;
  }

  let checkDecoded: string;
  try {
    checkDecoded = decodeURIComponent(decoded);
  } catch {
    return { ok: false, status: 400, message: 'malformed path encoding' };
  }
  if (checkDecoded !== decoded) {
    return { ok: false, status: 400, message: 'excessive path encoding' };
  }

  if (hasInvalidPathChars(decoded)) {
    return { ok: false, status: 400, message: 'invalid characters in proxy path' };
  }

  let normalized = normalizePosixPath(decoded.startsWith('/') ? decoded : `/${decoded}`);
  if (stripPrefix) {
    const normalizedPrefix = stripPrefix.replace(/\/+$/, '');
    if (normalizedPrefix) {
      const cleanPrefix = normalizePosixPath(normalizedPrefix.startsWith('/') ? normalizedPrefix : `/${normalizedPrefix}`);
      if (normalized === cleanPrefix) {
        normalized = '/';
      } else if (normalized.startsWith(`${cleanPrefix}/`)) {
        normalized = normalized.slice(cleanPrefix.length);
      }
    }
  }
  if (!normalized.startsWith('/')) {
    normalized = `/${normalized}`;
  }

  const normalizedLower = normalized.toLowerCase();
  for (const rawBlocked of blockedPrefixes) {
    const blocked = (rawBlocked.replace(/\/+$/, '') || '/').toLowerCase();
    if (normalizedLower === blocked || normalizedLower.startsWith(`${blocked}/`)) {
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
  /** Maximum request body size in bytes before returning 413 (default 5 MiB). */
  maxBodyBytes?: number;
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
