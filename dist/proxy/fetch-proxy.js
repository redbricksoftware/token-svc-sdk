import { applyUpstreamAuth, isStreamingProxyPath, validateAndStripProxyPath, } from './path-guard.js';
const SAFE_RESPONSE_HEADERS = [
    'content-type',
    'content-disposition',
    'location',
    'x-request-id',
    'retry-after',
    'x-vercel-ai-ui-message-stream',
    'cache-control',
    'x-accel-buffering',
];
function jsonError(status, message, extra) {
    return new Response(JSON.stringify({ message, ...extra }), {
        status,
        headers: { 'Content-Type': 'application/json' },
    });
}
/**
 * Web-standard `(Request) => Promise<Response>` reverse-proxy handler for
 * Next.js App Router, Remix, Hono, Edge, Bun, or Deno backends.
 *
 * Drops browser cookies and inbound Authorization / X-Admin-Key headers,
 * blocks internal-only paths with 403, and injects the server-side key.
 * Always wrap this handler in your own authentication/authorization guard.
 */
export function createFetchProxyHandler(options) {
    const baseUrl = options.baseUrl.replace(/\/+$/, '');
    const fetchImpl = options.fetch ?? globalThis.fetch;
    const timeoutMs = options.timeoutMs ?? 15_000;
    const streamTimeoutMs = options.streamTimeoutMs ?? 120_000;
    return async function handleTokenSvcProxy(request) {
        const reqUrl = new URL(request.url);
        const guard = validateAndStripProxyPath(reqUrl.pathname, options.stripPrefix, options.blockedPrefixes);
        if (!guard.ok) {
            return jsonError(guard.status, guard.message);
        }
        // Build a fresh header bag so Cookie, Authorization, and X-Admin-Key from
        // the browser are never forwarded upstream.
        const upstreamHeaders = new Headers();
        applyUpstreamAuth(upstreamHeaders, options.apiKey);
        const contentType = request.headers.get('content-type');
        if (contentType)
            upstreamHeaders.set('Content-Type', contentType);
        const accept = request.headers.get('accept');
        if (accept)
            upstreamHeaders.set('Accept', accept);
        if (options.getUpstreamHeaders) {
            const extra = await options.getUpstreamHeaders(request);
            for (const [k, v] of Object.entries(extra)) {
                upstreamHeaders.set(k, v);
            }
        }
        const method = request.method.toUpperCase();
        const targetUrl = `${baseUrl}${guard.path}${reqUrl.search}`;
        const streaming = isStreamingProxyPath(guard.path);
        const timeoutCtrl = new AbortController();
        const timer = setTimeout(() => timeoutCtrl.abort('timeout'), streaming ? streamTimeoutMs : timeoutMs);
        const onRequestAbort = () => {
            timeoutCtrl.abort(request.signal.reason ?? 'client-closed');
        };
        if (request.signal.aborted) {
            timeoutCtrl.abort(request.signal.reason ?? 'client-closed');
        }
        else {
            request.signal.addEventListener('abort', onRequestAbort, { once: true });
        }
        const cleanupAbort = () => {
            clearTimeout(timer);
            request.signal.removeEventListener('abort', onRequestAbort);
        };
        const hasBody = method === 'POST' || method === 'PUT' || method === 'PATCH';
        let body;
        if (hasBody) {
            const text = await request.text();
            if (text !== '')
                body = text;
        }
        let upstream;
        try {
            upstream = await fetchImpl(targetUrl, {
                method,
                headers: upstreamHeaders,
                body,
                signal: timeoutCtrl.signal,
            });
        }
        catch {
            cleanupAbort();
            if (timeoutCtrl.signal.reason === 'timeout') {
                return jsonError(504, 'token-svc timed out');
            }
            return jsonError(502, 'token-svc is unreachable');
        }
        if (!streaming) {
            cleanupAbort();
        }
        if (upstream.status >= 500) {
            return upstream.status === 503
                ? jsonError(503, 'token-svc is temporarily unavailable', { upstreamStatus: 503 })
                : jsonError(502, `token-svc returned ${upstream.status}`, { upstreamStatus: upstream.status });
        }
        const outHeaders = new Headers();
        for (const h of SAFE_RESPONSE_HEADERS) {
            const val = upstream.headers.get(h);
            if (val)
                outHeaders.set(h, val);
        }
        if (upstream.status === 204) {
            cleanupAbort();
            return new Response(null, { status: 204, headers: outHeaders });
        }
        if (!streaming || upstream.body === null) {
            cleanupAbort();
            return new Response(upstream.body, { status: upstream.status, headers: outHeaders });
        }
        const reader = upstream.body.getReader();
        const stream = new ReadableStream({
            async pull(controller) {
                try {
                    const { done, value } = await reader.read();
                    if (done) {
                        cleanupAbort();
                        controller.close();
                        return;
                    }
                    controller.enqueue(value);
                }
                catch (err) {
                    cleanupAbort();
                    controller.error(err);
                }
            },
            async cancel(reason) {
                try {
                    await reader.cancel(reason);
                }
                finally {
                    cleanupAbort();
                }
            },
        });
        return new Response(stream, { status: upstream.status, headers: outHeaders });
    };
}
