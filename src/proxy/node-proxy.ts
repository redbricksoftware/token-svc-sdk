import type { IncomingMessage, ServerResponse } from 'node:http';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import type { ReadableStream as NodeWebReadableStream } from 'node:stream/web';
import {
  applyUpstreamAuth,
  isStreamingProxyPath,
  validateAndStripProxyPath,
  type TokenSvcProxyBaseOptions,
} from './path-guard.js';

export interface NodeProxyRequest extends IncomingMessage {
  /** Pre-parsed body when mounted behind Express `express.json()` or NestJS. */
  body?: unknown;
  /** Optional Express originalUrl/path fallback. */
  originalUrl?: string;
}

export interface NodeProxyHandlerOptions extends TokenSvcProxyBaseOptions {
  /** Optional hook to add extra trusted upstream headers per request. */
  getUpstreamHeaders?: (req: NodeProxyRequest) => Record<string, string> | Promise<Record<string, string>>;
}

const SAFE_RESPONSE_HEADERS = [
  'content-type',
  'content-disposition',
  'location',
  'x-request-id',
  'retry-after',
  'x-vercel-ai-ui-message-stream',
  'cache-control',
  'x-accel-buffering',
] as const;

function writeJson(res: ServerResponse, status: number, payload: Record<string, unknown>): void {
  if (res.headersSent) {
    res.end();
    return;
  }
  const body = JSON.stringify(payload);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(body);
}

async function readRawBody(req: NodeProxyRequest): Promise<string | undefined> {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') return req.body;
    if (Buffer.isBuffer(req.body)) return req.body.toString('utf8');
    return JSON.stringify(req.body);
  }
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as Uint8Array));
  }
  if (chunks.length === 0) return undefined;
  return Buffer.concat(chunks).toString('utf8');
}

/**
 * Node.js `(req, res) => Promise<void>` reverse-proxy handler compatible with
 * Express, NestJS, Fastify (raw reply), and plain `node:http` servers.
 *
 * Drops browser cookies and inbound Authorization / X-Admin-Key headers,
 * blocks internal-only paths with 403, and injects the server-side key.
 * Always wrap this handler in your own authentication/authorization guard.
 */
export function createNodeProxyHandler(
  options: NodeProxyHandlerOptions,
): (req: NodeProxyRequest, res: ServerResponse) => Promise<void> {
  const baseUrl = options.baseUrl.replace(/\/+$/, '');
  const fetchImpl = options.fetch ?? globalThis.fetch;
  const timeoutMs = options.timeoutMs ?? 15_000;
  const streamTimeoutMs = options.streamTimeoutMs ?? 120_000;

  return async function handleTokenSvcNodeProxy(
    req: NodeProxyRequest,
    res: ServerResponse,
  ): Promise<void> {
    const rawUrl = req.originalUrl ?? req.url ?? '/';
    const qIndex = rawUrl.indexOf('?');
    const pathname = qIndex === -1 ? rawUrl : rawUrl.slice(0, qIndex);
    const search = qIndex === -1 ? '' : rawUrl.slice(qIndex);

    const guard = validateAndStripProxyPath(
      pathname,
      options.stripPrefix,
      options.blockedPrefixes,
    );
    if (!guard.ok) {
      writeJson(res, guard.status, { message: guard.message });
      return;
    }

    // Build a fresh header bag so Cookie, Authorization, and X-Admin-Key from
    // the browser are never forwarded upstream.
    const upstreamHeaders = new Headers();
    applyUpstreamAuth(upstreamHeaders, options.apiKey);

    const contentType = req.headers['content-type'];
    if (typeof contentType === 'string') upstreamHeaders.set('Content-Type', contentType);
    const accept = req.headers['accept'];
    if (typeof accept === 'string') upstreamHeaders.set('Accept', accept);

    if (options.getUpstreamHeaders) {
      const extra = await options.getUpstreamHeaders(req);
      for (const [k, v] of Object.entries(extra)) {
        upstreamHeaders.set(k, v);
      }
    }

    const method = (req.method ?? 'GET').toUpperCase();
    const targetUrl = `${baseUrl}${guard.path}${search}`;

    const streaming = isStreamingProxyPath(guard.path);
    const timeoutCtrl = new AbortController();
    const timer = setTimeout(() => timeoutCtrl.abort('timeout'), streaming ? streamTimeoutMs : timeoutMs);
    const onClientClose = (): void => {
      if (!res.writableEnded) timeoutCtrl.abort('client-closed');
    };
    if (typeof req.once === 'function') {
      req.once('close', onClientClose);
    }
    const cleanupAbort = (): void => {
      clearTimeout(timer);
      if (typeof req.removeListener === 'function') {
        req.removeListener('close', onClientClose);
      }
    };
    const hasBody = method === 'POST' || method === 'PUT' || method === 'PATCH';
    const rawBody = hasBody ? await readRawBody(req) : undefined;
    if (rawBody !== undefined && !upstreamHeaders.has('Content-Type')) {
      upstreamHeaders.set('Content-Type', 'application/json');
    }

    let upstream: Response;
    try {
      upstream = await fetchImpl(targetUrl, {
        method,
        headers: upstreamHeaders,
        body: rawBody,
        signal: timeoutCtrl.signal,
      });
    } catch {
      cleanupAbort();
      if (timeoutCtrl.signal.reason === 'client-closed') {
        return;
      }
      if (timeoutCtrl.signal.reason === 'timeout') {
        writeJson(res, 504, { message: 'token-svc timed out' });
        return;
      }
      writeJson(res, 502, { message: 'token-svc is unreachable' });
      return;
    }
    if (!streaming) {
      cleanupAbort();
    }

    if (upstream.status >= 500) {
      if (upstream.status === 503) {
        writeJson(res, 503, { message: 'token-svc is temporarily unavailable', upstreamStatus: 503 });
      } else {
        writeJson(res, 502, {
          message: `token-svc returned ${upstream.status}`,
          upstreamStatus: upstream.status,
        });
      }
      return;
    }

    res.statusCode = upstream.status;
    for (const h of SAFE_RESPONSE_HEADERS) {
      const val = upstream.headers.get(h);
      if (val) res.setHeader(h, val);
    }

    if (upstream.status === 204 || upstream.body === null) {
      cleanupAbort();
      res.end();
      return;
    }

    if (typeof res.write === 'function' && typeof res.once === 'function') {
      const contentTypeHeader = upstream.headers.get('content-type') ?? '';
      const isStreamResponse =
        streaming ||
        contentTypeHeader.includes('text/event-stream') ||
        Boolean(upstream.headers.get('x-vercel-ai-ui-message-stream'));
      if (isStreamResponse && typeof res.flushHeaders === 'function') {
        res.flushHeaders();
      }
      try {
        await pipeline(Readable.fromWeb(upstream.body as NodeWebReadableStream<Uint8Array>), res);
      } catch {
        if (!res.writableEnded) {
          res.end();
        }
      } finally {
        cleanupAbort();
      }
      return;
    }

    try {
      const buf = Buffer.from(await upstream.arrayBuffer());
      res.end(buf);
    } finally {
      cleanupAbort();
    }
  };
}
