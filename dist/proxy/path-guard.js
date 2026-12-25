const DEFAULT_BLOCKED_PREFIXES = ['/internal'];
const INVALID_PATH_LITERAL_CHARS_RE = /[\\?#]/;
const MAX_DECODE_ROUNDS = 5;
function hasInvalidPathChars(value) {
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
 * Strips an optional mount prefix, iteratively decodes percent-encoding,
 * rejects smuggling characters (`\`, `?`, `#`, ASCII control chars),
 * normalizes dot segments and repeated slashes, and blocks internal-only
 * prefixes (default: `/internal` and `/internal/*`) case-insensitively with 403.
 */
export function validateAndStripProxyPath(rawPathname, stripPrefix, blockedPrefixes = DEFAULT_BLOCKED_PREFIXES) {
    if (hasInvalidPathChars(rawPathname)) {
        return { ok: false, status: 400, message: 'invalid characters in proxy path' };
    }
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
    if (hasInvalidPathChars(stripped)) {
        return { ok: false, status: 400, message: 'invalid characters in proxy path' };
    }
    let decoded = stripped;
    for (let round = 0; round < MAX_DECODE_ROUNDS; round++) {
        let next;
        try {
            next = decodeURIComponent(decoded);
        }
        catch {
            return { ok: false, status: 400, message: 'malformed path encoding' };
        }
        if (next === decoded)
            break;
        decoded = next;
    }
    let checkDecoded;
    try {
        checkDecoded = decodeURIComponent(decoded);
    }
    catch {
        return { ok: false, status: 400, message: 'malformed path encoding' };
    }
    if (checkDecoded !== decoded) {
        return { ok: false, status: 400, message: 'excessive path encoding' };
    }
    if (hasInvalidPathChars(decoded)) {
        return { ok: false, status: 400, message: 'invalid characters in proxy path' };
    }
    const normalized = normalizePosixPath(decoded.startsWith('/') ? decoded : `/${decoded}`);
    const normalizedLower = normalized.toLowerCase();
    for (const rawBlocked of blockedPrefixes) {
        const blocked = (rawBlocked.replace(/\/+$/, '') || '/').toLowerCase();
        if (normalizedLower === blocked || normalizedLower.startsWith(`${blocked}/`)) {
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
