import {
  applyUpstreamAuth,
  validateAndStripProxyPath,
  type TokenSvcProxyBaseOptions,
} from './path-guard.js';

export interface FetchProxyHandlerOptions extends TokenSvcProxyBaseOptions {
  /** Optional hook to add extra trusted upstream headers per request. */
  getUpstreamHeaders?: (request: Request) => Record<string, string> | Promise<Record<string, string>>;
}

const SAFE_RESPONSE_HEADERS = [
  'content-type',
  'content-disposition',
  'location',
  'x-request-id',
  'retry-after',
] as const;

function jsonError(status: number, message: string, extra?: Record<string, unknown>): Response {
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
export function createFetchProxyHandler(
  options: FetchProxyHandlerOptions,
): (request: Request) => Promise<Response> {
  const baseUrl = options.baseUrl.replace(/\/+$/, '');
  const fetchImpl = options.fetch ?? globalThis.fetch;
  const timeoutMs = options.timeoutMs ?? 15_000;

  return async function handleTokenSvcProxy(request: Request): Promise<Response> {
    const reqUrl = new URL(request.url);
    const guard = validateAndStripProxyPath(
      reqUrl.pathname,
      options.stripPrefix,
      options.blockedPrefixes,
    );
    if (!guard.ok) {
      return jsonError(guard.status, guard.message);
    }

    // Build a fresh header bag so Cookie, Authorization, and X-Admin-Key from
    // the browser are never forwarded upstream.
    const upstreamHeaders = new Headers();
    applyUpstreamAuth(upstreamHeaders, options.apiKey);

    const contentType = request.headers.get('content-type');
    if (contentType) upstreamHeaders.set('Content-Type', contentType);
    const accept = request.headers.get('accept');
    if (accept) upstreamHeaders.set('Accept', accept);

    if (options.getUpstreamHeaders) {
      const extra = await options.getUpstreamHeaders(request);
      for (const [k, v] of Object.entries(extra)) {
        upstreamHeaders.set(k, v);
      }
    }

    const method = request.method.toUpperCase();
    const targetUrl = `${baseUrl}${guard.path}${reqUrl.search}`;

    const timeoutCtrl = new AbortController();
    const timer = setTimeout(() => timeoutCtrl.abort('timeout'), timeoutMs);
    const hasBody = method === 'POST' || method === 'PUT' || method === 'PATCH';
    let body: BodyInit | undefined;
    if (hasBody) {
      const text = await request.text();
      if (text !== '') body = text;
    }

    let upstream: Response;
    try {
      upstream = await fetchImpl(targetUrl, {
        method,
        headers: upstreamHeaders,
        body,
        signal: timeoutCtrl.signal,
      });
    } catch {
      clearTimeout(timer);
      if (timeoutCtrl.signal.reason === 'timeout') {
        return jsonError(504, 'token-svc timed out');
      }
      return jsonError(502, 'token-svc is unreachable');
    }
    clearTimeout(timer);

    if (upstream.status >= 500) {
      return upstream.status === 503
        ? jsonError(503, 'token-svc is temporarily unavailable', { upstreamStatus: 503 })
        : jsonError(502, `token-svc returned ${upstream.status}`, { upstreamStatus: upstream.status });
    }

    const outHeaders = new Headers();
    for (const h of SAFE_RESPONSE_HEADERS) {
      const val = upstream.headers.get(h);
      if (val) outHeaders.set(h, val);
    }

    if (upstream.status === 204) {
      return new Response(null, { status: 204, headers: outHeaders });
    }

    return new Response(upstream.body, { status: upstream.status, headers: outHeaders });
  };
}
