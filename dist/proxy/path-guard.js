const DEFAULT_BLOCKED_PREFIXES = ['/internal'];
/**
 * Pure POSIX-style path normalization so this module runs identically in Node
 * and Edge runtimes (no `node:path` import required).
 */
function normalizePosixPath(input) {
    const isAbs = input.startsWith('/');
    const segments = [];
    for (const part of input.split('/')) {
        if (part === '' || part === '.')
            continue;
        if (part === '..') {
            if (segments.length > 0)
                segments.pop();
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
export function validateAndStripProxyPath(rawPathname, stripPrefix, blockedPrefixes = DEFAULT_BLOCKED_PREFIXES) {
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
    let decoded;
    try {
        decoded = decodeURIComponent(stripped);
    }
    catch {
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
const STREAMING_PATH_PATTERNS = [
    /^\/v1\/admin\/ai\/chat$/,
    /^\/v1\/ai\/chat$/,
    /^\/v1\/mcp(\/|$)/,
    /^\/v1\/admin\/organizations\/[^/]+\/exports\/[^/]+\.csv$/,
    /^\/v1\/admin\/organizations\/[^/]+\/usage\.csv$/,
];
/** Returns true for long-lived chunked/SSE routes (AI chat, MCP, CSV streams). */
export function isStreamingProxyPath(path) {
    return STREAMING_PATH_PATTERNS.some((re) => re.test(path));
}
export function applyUpstreamAuth(headers, apiKey) {
    if (apiKey.startsWith('tok_live_')) {
        headers.set('Authorization', `Bearer ${apiKey}`);
    }
    else {
        headers.set('X-Admin-Key', apiKey);
    }
}
