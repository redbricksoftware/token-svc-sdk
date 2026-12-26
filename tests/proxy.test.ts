import { describe, expect, it, jest } from '@jest/globals';
import { Readable, Writable } from 'node:stream';
import type { ServerResponse } from 'node:http';
import {
  createFetchProxyHandler,
  createNodeProxyHandler,
  validateAndStripProxyPath,
  type NodeProxyRequest,
} from '../src/proxy/index.js';

function createMockNodeResponse() {
  const headers: Record<string, string> = {};
  const chunks: Buffer[] = [];
  let statusCode = 200;
  let ended = false;

  const stream = new Writable({
    write(chunk, _encoding, callback) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      callback();
    },
    final(callback) {
      ended = true;
      callback();
    },
  });

  const res = Object.assign(stream, {
    headersSent: false,
    setHeader(name: string, value: string) {
      headers[name.toLowerCase()] = value;
    },
  }) as unknown as ServerResponse;

  Object.defineProperty(res, 'statusCode', {
    get: () => statusCode,
    set: (val: number) => {
      statusCode = val;
    },
    enumerable: true,
    configurable: true,
  });

  return {
    res,
    getStatus: () => statusCode,
    getHeaders: () => headers,
    getBody: () => Buffer.concat(chunks).toString('utf8'),
    isEnded: () => ended,
  };
}

describe('validateAndStripProxyPath', () => {
  it('strips mount prefix and normalizes slashes/dot segments', () => {
    expect(validateAndStripProxyPath('/admin/token-svc/v1/admin/organizations', '/admin/token-svc')).toEqual({
      ok: true,
      path: '/v1/admin/organizations',
    });
    expect(validateAndStripProxyPath('/admin/token-svc//v1/catalog/../catalog/llms', '/admin/token-svc')).toEqual({
      ok: true,
      path: '/v1/catalog/llms',
    });
  });

  it('blocks /internal and encoded/traversal variants with 403', () => {
    expect(validateAndStripProxyPath('/internal', undefined)).toEqual({
      ok: false,
      status: 403,
      message: 'internal paths are not proxied',
    });
    expect(validateAndStripProxyPath('/admin/token-svc/v1/../internal/secret', '/admin/token-svc')).toEqual({
      ok: false,
      status: 403,
      message: 'internal paths are not proxied',
    });
    expect(validateAndStripProxyPath('/admin/token-svc/%69nternal/metrics', '/admin/token-svc')).toEqual({
      ok: false,
      status: 403,
      message: 'internal paths are not proxied',
    });
    expect(validateAndStripProxyPath('/custom/secret/path', undefined, ['/custom/secret'])).toEqual({
      ok: false,
      status: 403,
      message: 'internal paths are not proxied',
    });
  });

  it('only strips mount prefix at a segment boundary', () => {
    expect(validateAndStripProxyPath('/admin', '/admin')).toEqual({
      ok: true,
      path: '/',
    });
    expect(validateAndStripProxyPath('/admin/v1/orgs', '/admin')).toEqual({
      ok: true,
      path: '/v1/orgs',
    });
    expect(validateAndStripProxyPath('/admin2/v1/orgs', '/admin')).toEqual({
      ok: true,
      path: '/admin2/v1/orgs',
    });
  });

  it('rejects malformed percent encoding with 400', () => {
    expect(validateAndStripProxyPath('/admin/token-svc/%ZZ', '/admin/token-svc')).toEqual({
      ok: false,
      status: 400,
      message: 'malformed path encoding',
    });
  });

  it('blocks double-encoded traversal, case variants, and smuggling characters', () => {
    expect(validateAndStripProxyPath('/%252e%252e/internal/secret')).toEqual({
      ok: false,
      status: 403,
      message: 'internal paths are not proxied',
    });
    expect(validateAndStripProxyPath('/Internal/metrics')).toEqual({
      ok: false,
      status: 403,
      message: 'internal paths are not proxied',
    });
    expect(validateAndStripProxyPath('/v1/orgs?admin=1')).toEqual({
      ok: false,
      status: 400,
      message: 'invalid characters in proxy path',
    });
    expect(validateAndStripProxyPath('/v1/orgs#frag')).toEqual({
      ok: false,
      status: 400,
      message: 'invalid characters in proxy path',
    });
    expect(validateAndStripProxyPath('/v1/orgs\\internal')).toEqual({
      ok: false,
      status: 400,
      message: 'invalid characters in proxy path',
    });
    expect(validateAndStripProxyPath('/v1/orgs%0aevil')).toEqual({
      ok: false,
      status: 400,
      message: 'invalid characters in proxy path',
    });
  });
});

describe('createFetchProxyHandler', () => {
  it('drops cookies and inbound auth, injects X-Admin-Key, and preserves CSV headers', async () => {
    const mockFetch = jest.fn<typeof fetch>().mockResolvedValue(
      new Response('id,cost\n1,100\n', {
        status: 200,
        headers: {
          'content-type': 'text/csv; charset=utf-8',
          'content-disposition': 'attachment; filename="export-1.csv"',
          'set-cookie': 'evil=1',
        },
      }),
    );

    const handler = createFetchProxyHandler({
      baseUrl: 'http://token-svc:3001',
      apiKey: 'tok_admin_server_secret',
      stripPrefix: '/admin/token-svc',
      fetch: mockFetch,
    });

    const req = new Request('https://app.example.com/admin/token-svc/v1/admin/organizations/org-1/exports/e1.csv?foo=bar', {
      headers: {
        cookie: 'session=browser-cookie',
        authorization: 'Bearer browser-jwt',
        'x-admin-key': 'spoofed',
        accept: 'text/csv',
      },
    });

    const res = await handler(req);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('text/csv; charset=utf-8');
    expect(res.headers.get('content-disposition')).toBe('attachment; filename="export-1.csv"');
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(await res.text()).toBe('id,cost\n1,100\n');

    const [url, init] = mockFetch.mock.calls[0];
    expect(url).toBe('http://token-svc:3001/v1/admin/organizations/org-1/exports/e1.csv?foo=bar');
    const sent = init?.headers as Headers;
    expect(sent.get('x-admin-key')).toBe('tok_admin_server_secret');
    expect(sent.get('authorization')).toBeNull();
    expect(sent.get('cookie')).toBeNull();
  });

  it('blocks /internal paths with 403 without calling upstream', async () => {
    const mockFetch = jest.fn<typeof fetch>();
    const handler = createFetchProxyHandler({
      baseUrl: 'http://token-svc:3001',
      apiKey: 'tok_admin_secret',
      stripPrefix: '/admin/token-svc',
      fetch: mockFetch,
    });

    const res = await handler(new Request('https://app.example.com/admin/token-svc/v1/%2e%2e/internal/debug'));
    expect(res.status).toBe(403);
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it('maps upstream 503, 500, and network/timeout errors safely', async () => {
    const f503 = jest.fn<typeof fetch>().mockResolvedValue(new Response('secret stack', { status: 503 }));
    const h503 = createFetchProxyHandler({ baseUrl: 'http://token-svc:3001', apiKey: 'k', fetch: f503 });
    const r503 = await h503(new Request('https://app.example.com/v1/catalog/llms'));
    expect(r503.status).toBe(503);
    expect(await r503.json()).toEqual({ message: 'token-svc is temporarily unavailable', upstreamStatus: 503 });

    const f500 = jest.fn<typeof fetch>().mockResolvedValue(new Response('db error', { status: 500 }));
    const h500 = createFetchProxyHandler({ baseUrl: 'http://token-svc:3001', apiKey: 'k', fetch: f500 });
    const r500 = await h500(new Request('https://app.example.com/v1/catalog/llms'));
    expect(r500.status).toBe(502);

    const fErr = jest.fn<typeof fetch>().mockRejectedValue(new Error('ECONNREFUSED'));
    const hErr = createFetchProxyHandler({ baseUrl: 'http://token-svc:3001', apiKey: 'k', fetch: fErr });
    const rErr = await hErr(new Request('https://app.example.com/v1/catalog/llms'));
    expect(rErr.status).toBe(502);

    const fTimeout = jest.fn<typeof fetch>().mockImplementation(async (_url, init) => {
      await new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
      });
      return new Response('never');
    });
    const hTimeout = createFetchProxyHandler({
      baseUrl: 'http://token-svc:3001',
      apiKey: 'k',
      timeoutMs: 20,
      fetch: fTimeout,
    });
    const rTimeout = await hTimeout(new Request('https://app.example.com/v1/catalog/llms'));
    expect(rTimeout.status).toBe(504);
  });
});

describe('createNodeProxyHandler', () => {
  it('handles pre-parsed Express body and injects Bearer for tok_live_* keys', async () => {
    const mockFetch = jest.fn<typeof fetch>().mockResolvedValue(
      new Response(JSON.stringify({ id: 'evt-1' }), {
        status: 201,
        headers: { 'content-type': 'application/json' },
      }),
    );

    const handler = createNodeProxyHandler({
      baseUrl: 'http://token-svc:3001',
      apiKey: 'tok_live_org_secret',
      stripPrefix: '/proxy',
      fetch: mockFetch,
    });

    const req = Object.assign(Readable.from([]), {
      method: 'POST',
      originalUrl: '/proxy/v1/usage?source=web',
      headers: {
        cookie: 'sid=123',
        authorization: 'Bearer user-jwt',
        'content-type': 'application/json',
      },
      body: { name: 'test' },
    }) as unknown as NodeProxyRequest;

    const mockRes = createMockNodeResponse();
    await handler(req, mockRes.res);

    expect(mockRes.getStatus()).toBe(201);
    expect(mockRes.getBody()).toBe(JSON.stringify({ id: 'evt-1' }));

    const [url, init] = mockFetch.mock.calls[0];
    expect(url).toBe('http://token-svc:3001/v1/usage?source=web');
    expect(init?.body).toBe(JSON.stringify({ name: 'test' }));
    const sent = init?.headers as Headers;
    expect(sent.get('authorization')).toBe('Bearer tok_live_org_secret');
    expect(sent.get('cookie')).toBeNull();
  });

  it('streams raw body and returns 403 for internal paths', async () => {
    const mockFetch = jest.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 204 }));
    const handler = createNodeProxyHandler({
      baseUrl: 'http://token-svc:3001',
      apiKey: 'tok_admin_secret',
      fetch: mockFetch,
    });

    const blockedReq = Object.assign(Readable.from([]), {
      method: 'GET',
      url: '/internal/health',
      headers: {},
    }) as unknown as NodeProxyRequest;
    const blockedRes = createMockNodeResponse();
    await handler(blockedReq, blockedRes.res);
    expect(blockedRes.getStatus()).toBe(403);
    expect(mockFetch).not.toHaveBeenCalled();

    const rawReq = Object.assign(Readable.from([Buffer.from('{"name":"raw"}')]), {
      method: 'POST',
      url: '/v1/admin/organizations',
      headers: { 'content-type': 'application/json' },
    }) as unknown as NodeProxyRequest;
    const rawRes = createMockNodeResponse();
    await handler(rawReq, rawRes.res);
    expect(rawRes.getStatus()).toBe(204);
    expect(mockFetch.mock.calls[0][1]?.body).toBe('{"name":"raw"}');
  });

  it('streams multi-chunk upstream responses without buffering', async () => {
    const encoder = new TextEncoder();
    const upstreamBody = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode('id,cost\n'));
        controller.enqueue(encoder.encode('1,100\n'));
        controller.close();
      },
    });
    const mockFetch = jest.fn<typeof fetch>().mockResolvedValue(
      new Response(upstreamBody, {
        status: 200,
        headers: { 'content-type': 'text/csv' },
      }),
    );
    const handler = createNodeProxyHandler({
      baseUrl: 'http://token-svc:3001',
      apiKey: 'tok_admin_secret',
      fetch: mockFetch,
    });
    const req = Object.assign(Readable.from([]), {
      method: 'GET',
      url: '/v1/admin/organizations/org-1/usage.csv',
      headers: {},
    }) as unknown as NodeProxyRequest;
    const mockRes = createMockNodeResponse();
    await handler(req, mockRes.res);
    expect(mockRes.getStatus()).toBe(200);
    expect(mockRes.getHeaders()['content-type']).toBe('text/csv');
    expect(mockRes.getBody()).toBe('id,cost\n1,100\n');
    expect(mockRes.isEnded()).toBe(true);
  });

  it('injects getUpstreamHeaders and maps 503, 500, network, and timeout errors in node proxy', async () => {
    const f503 = jest.fn<typeof fetch>().mockResolvedValue(new Response('secret', { status: 503 }));
    const h503 = createNodeProxyHandler({
      baseUrl: 'http://token-svc:3001',
      apiKey: 'tok_admin_secret',
      getUpstreamHeaders: async () => ({ 'X-Trace-Id': 'tr-1' }),
      fetch: f503,
    });
    const req = Object.assign(Readable.from([]), { method: 'PATCH', url: '/v1/admin/organizations/o1', headers: {} }) as unknown as NodeProxyRequest;
    const res503 = createMockNodeResponse();
    await h503(req, res503.res);
    expect(res503.getStatus()).toBe(503);
    expect((f503.mock.calls[0][1]?.headers as Headers).get('x-trace-id')).toBe('tr-1');

    const f500 = jest.fn<typeof fetch>().mockResolvedValue(new Response('boom', { status: 500 }));
    const res500 = createMockNodeResponse();
    await createNodeProxyHandler({ baseUrl: 'http://token-svc:3001', apiKey: 'k', fetch: f500 })(
      Object.assign(Readable.from([]), { method: 'PUT', url: '/v1/x', headers: {} }) as unknown as NodeProxyRequest,
      res500.res,
    );
    expect(res500.getStatus()).toBe(502);

    const fNet = jest.fn<typeof fetch>().mockRejectedValue(new Error('ECONNREFUSED'));
    const resNet = createMockNodeResponse();
    await createNodeProxyHandler({ baseUrl: 'http://token-svc:3001', apiKey: 'k', fetch: fNet })(
      Object.assign(Readable.from([]), { method: 'DELETE', url: '/v1/x', headers: {} }) as unknown as NodeProxyRequest,
      resNet.res,
    );
    expect(resNet.getStatus()).toBe(502);

    const fTimeout = jest.fn<typeof fetch>().mockImplementation(async (_url, init) => {
      await new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
      });
      return new Response('never');
    });
    const resTimeout = createMockNodeResponse();
    await createNodeProxyHandler({ baseUrl: 'http://token-svc:3001', apiKey: 'k', timeoutMs: 20, fetch: fTimeout })(
      Object.assign(Readable.from([]), { method: 'GET', url: '/v1/x', headers: {} }) as unknown as NodeProxyRequest,
      resTimeout.res,
    );
    expect(resTimeout.getStatus()).toBe(504);
  });

  it('streams AI UI message responses without buffering and preserves streaming headers', async () => {
    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode('data: {"type":"text-delta","delta":"hello"}\n\n'));
        controller.enqueue(encoder.encode('data: [DONE]\n\n'));
        controller.close();
      },
    });
    const fetchMock = jest.fn<typeof fetch>().mockResolvedValue(
      new Response(stream, {
        status: 200,
        headers: {
          'content-type': 'text/event-stream; charset=utf-8',
          'x-vercel-ai-ui-message-stream': 'v1',
          'cache-control': 'no-cache',
          'x-accel-buffering': 'no',
        },
      }),
    );

    // Fetch proxy preserves headers and streams chunks
    const fetchHandler = createFetchProxyHandler({
      baseUrl: 'http://token-svc:3001',
      apiKey: 'tok_admin_secret',
      fetch: fetchMock,
      timeoutMs: 10,
      streamTimeoutMs: 5_000,
    });
    const fResp = await fetchHandler(new Request('http://app.local/v1/admin/ai/chat', { method: 'POST', body: '{"messages":[]}' }));
    expect(fResp.status).toBe(200);
    expect(fResp.headers.get('x-vercel-ai-ui-message-stream')).toBe('v1');
    expect(fResp.headers.get('cache-control')).toBe('no-cache');
    expect(fResp.headers.get('x-accel-buffering')).toBe('no');
    expect(await fResp.text()).toContain('text-delta');

    // Node proxy flushes headers and streams chunks
    const nodeHandler = createNodeProxyHandler({
      baseUrl: 'http://token-svc:3001',
      apiKey: 'tok_admin_secret',
      fetch: fetchMock,
      timeoutMs: 10,
      streamTimeoutMs: 5_000,
    });
    fetchMock.mockResolvedValueOnce(
      new Response(
        new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(encoder.encode('chunk-a'));
            controller.close();
          },
        }),
        {
          status: 200,
          headers: {
            'content-type': 'text/event-stream',
            'x-vercel-ai-ui-message-stream': 'v1',
          },
        },
      ),
    );
    const req = Object.assign(Readable.from(['{"messages":[]}']), {
      method: 'POST',
      url: '/v1/ai/chat',
      headers: { 'content-type': 'application/json' },
    }) as unknown as NodeProxyRequest;
    const mockRes = createMockNodeResponse();
    const flushHeaders = jest.fn();
    Object.assign(mockRes.res, { flushHeaders });
    await nodeHandler(req, mockRes.res);
    expect(flushHeaders).toHaveBeenCalledTimes(1);
    expect(mockRes.getHeaders()['x-vercel-ai-ui-message-stream']).toBe('v1');
    expect(mockRes.getBody()).toBe('chunk-a');
  });

  it('propagates client abort signal on streaming fetch proxy', async () => {
    let seenSignal: AbortSignal | null | undefined;
    const fetchMock = jest.fn<typeof fetch>().mockImplementation(async (_url, init) => {
      seenSignal = init?.signal;
      await new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
      });
      return new Response('never');
    });
    const handler = createFetchProxyHandler({
      baseUrl: 'http://token-svc:3001',
      apiKey: 'tok_admin_secret',
      fetch: fetchMock,
    });
    const clientCtrl = new AbortController();
    const promise = handler(
      new Request('http://app.local/v1/admin/ai/chat', {
        method: 'POST',
        body: '{"messages":[]}',
        signal: clientCtrl.signal,
      }),
    );
    await new Promise((r) => setTimeout(r, 10));
    clientCtrl.abort('user-cancelled');
    await promise;
    expect(seenSignal?.aborted).toBe(true);
  });

  it('sends redirect: manual and returns 413 when body exceeds maxBodyBytes on fetch and node proxies', async () => {
    const mockFetch = jest.fn<typeof fetch>().mockResolvedValue(new Response('{}', { status: 200 }));
    const fetchHandler = createFetchProxyHandler({
      baseUrl: 'http://token-svc:3001',
      apiKey: 'tok_admin_secret',
      maxBodyBytes: 10,
      fetch: mockFetch,
    });

    await fetchHandler(new Request('http://app.local/v1/orgs', { method: 'GET' }));
    expect(mockFetch.mock.calls[0][1]?.redirect).toBe('manual');

    const tooLargeFetch = await fetchHandler(
      new Request('http://app.local/v1/orgs', { method: 'POST', body: '0123456789abcdef' }),
    );
    expect(tooLargeFetch.status).toBe(413);
    expect(mockFetch).toHaveBeenCalledTimes(1);

    const nodeHandler = createNodeProxyHandler({
      baseUrl: 'http://token-svc:3001',
      apiKey: 'tok_admin_secret',
      maxBodyBytes: 10,
      fetch: mockFetch,
    });
    const req = Object.assign(Readable.from([Buffer.from('0123456789abcdef')]), {
      method: 'POST',
      originalUrl: '/v1/orgs',
      headers: { 'content-type': 'application/json' },
    }) as unknown as NodeProxyRequest;
    const mockRes = createMockNodeResponse();
    await nodeHandler(req, mockRes.res);
    expect(mockRes.getStatus()).toBe(413);
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });

  it('blocks %2F-encoded mount prefix bypass, cancels streaming 5xx bodies, and forwards nosniff', async () => {
    expect(validateAndStripProxyPath('/admin%2Ftoken-svc/internal/secret', '/admin/token-svc')).toEqual({
      ok: false,
      status: 403,
      message: 'internal paths are not proxied',
    });

    const cancelSpy = jest.fn(async () => undefined);
    const mockFetch = jest.fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(new ReadableStream({ cancel: cancelSpy }), { status: 502 }))
      .mockResolvedValueOnce(
        new Response('{}', {
          status: 200,
          headers: { 'x-content-type-options': 'nosniff' },
        }),
      );

    const fetchHandler = createFetchProxyHandler({
      baseUrl: 'http://token-svc:3001',
      apiKey: 'tok_admin_secret',
      fetch: mockFetch,
    });
    const streamErr = await fetchHandler(new Request('http://app.local/v1/admin/ai/chat', { method: 'POST', body: '{}' }));
    expect(streamErr.status).toBe(502);
    expect(cancelSpy).toHaveBeenCalled();

    const okRes = await fetchHandler(new Request('http://app.local/v1/catalog/llms'));
    expect(okRes.headers.get('x-content-type-options')).toBe('nosniff');
  });

  it('rejects malformed URLs in node proxy with 400 and cancels streaming 5xx body', async () => {
    const cancelSpy = jest.fn(async () => undefined);
    const mockFetch = jest.fn<typeof fetch>().mockResolvedValueOnce(
      new Response(new ReadableStream({ cancel: cancelSpy }), { status: 503 }),
    );
    const nodeHandler = createNodeProxyHandler({
      baseUrl: 'http://token-svc:3001',
      apiKey: 'tok_admin_secret',
      fetch: mockFetch,
    });

    const badRes = createMockNodeResponse();
    await nodeHandler(
      Object.assign(Readable.from([]), {
        method: 'GET',
        originalUrl: 'http://[invalid',
        headers: {},
      }) as unknown as NodeProxyRequest,
      badRes.res,
    );
    expect(badRes.getStatus()).toBe(400);

    const errRes = createMockNodeResponse();
    await nodeHandler(
      Object.assign(Readable.from([]), {
        method: 'POST',
        originalUrl: '/v1/admin/ai/chat',
        headers: {},
      }) as unknown as NodeProxyRequest,
      errRes.res,
    );
    expect(errRes.getStatus()).toBe(503);
    expect(cancelSpy).toHaveBeenCalled();
  });

  it('covers Content-Length fast-reject 413, pre-parsed Buffer/string 413, and streaming cancel/error paths', async () => {
    const fetchHandler = createFetchProxyHandler({
      baseUrl: 'http://token-svc:3001',
      apiKey: 'tok_admin_secret',
      maxBodyBytes: 8,
      fetch: jest.fn<typeof fetch>(),
    });
    expect(
      (
        await fetchHandler(
          new Request('http://app.local/v1/orgs', {
            method: 'POST',
            headers: { 'content-length': '500' },
            body: 'ok',
          }),
        )
      ).status,
    ).toBe(413);

    const nodeHandler = createNodeProxyHandler({
      baseUrl: 'http://token-svc:3001',
      apiKey: 'tok_admin_secret',
      maxBodyBytes: 8,
      fetch: jest.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 204 })),
    });
    const buf413 = createMockNodeResponse();
    await nodeHandler(
      Object.assign(Readable.from([]), {
        method: 'POST',
        url: '/v1/orgs',
        headers: {},
        body: Buffer.alloc(12, 0x61),
      }) as unknown as NodeProxyRequest,
      buf413.res,
    );
    expect(buf413.getStatus()).toBe(413);

    const cl413 = createMockNodeResponse();
    await nodeHandler(
      Object.assign(Readable.from([]), {
        method: 'POST',
        url: '/v1/orgs',
        headers: { 'content-length': '999' },
      }) as unknown as NodeProxyRequest,
      cl413.res,
    );
    expect(cl413.getStatus()).toBe(413);

    const emptyPost = createMockNodeResponse();
    await nodeHandler(
      Object.assign(Readable.from([]), {
        method: 'POST',
        url: '/v1/orgs',
        headers: {},
      }) as unknown as NodeProxyRequest,
      emptyPost.res,
    );
    expect(emptyPost.getStatus()).toBe(204);
  });

  it('rejects excessive and deeply malformed percent-encoding in path guard', () => {
    // 6 rounds of valid encoding of 'a' -> exceeds MAX_DECODE_ROUNDS (5)
    expect(validateAndStripProxyPath('/%25252525252561')).toEqual({
      ok: false,
      status: 400,
      message: 'excessive path encoding',
    });
    // 5 rounds of encoding wrapping malformed '%ZZ' -> round 5 yields '%ZZ', caught in final checkDecoded
    expect(validateAndStripProxyPath('/%2525252525ZZ')).toEqual({
      ok: false,
      status: 400,
      message: 'malformed path encoding',
    });
  });

  it('covers fetch proxy getUpstreamHeaders, null POST body, pre-aborted signal, and stream cancel/error', async () => {
    let seenHeaders: Headers | undefined;
    const mockFetch = jest.fn<typeof fetch>().mockImplementation(async (_url, init) => {
      seenHeaders = new Headers(init?.headers);
      return jsonResponse({ ok: true });
    });

    function jsonResponse(body: unknown, status = 200): Response {
      return new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const handler = createFetchProxyHandler({
      baseUrl: 'http://token-svc:3001',
      apiKey: 'tok_admin_secret',
      getUpstreamHeaders: async () => ({ 'X-Trusted-Org': 'org-99' }),
      fetch: mockFetch,
    });
    // POST with null body exercises request.body === null branch
    const res = await handler(new Request('http://app.local/v1/orgs', { method: 'POST' }));
    expect(res.status).toBe(200);
    expect(seenHeaders?.get('x-trusted-org')).toBe('org-99');

    // Pre-aborted request signal aborts immediately
    const preAborted = new AbortController();
    preAborted.abort('client-gone');
    mockFetch.mockImplementationOnce(async (_url, init) => {
      expect(init?.signal?.aborted).toBe(true);
      throw new Error('aborted');
    });
    const abortedRes = await handler(new Request('http://app.local/v1/orgs', { signal: preAborted.signal }));
    expect(abortedRes.status).toBe(502);

    // Streaming cancel invokes upstream reader.cancel()
    const cancelSpy = jest.fn(async () => undefined);
    mockFetch.mockResolvedValueOnce(
      new Response(
        new ReadableStream<Uint8Array>({
          start(controller) {
            controller.enqueue(new TextEncoder().encode('chunk-1'));
          },
          cancel: cancelSpy,
        }),
        { status: 200, headers: { 'content-type': 'text/event-stream' } },
      ),
    );
    const streamRes = await handler(new Request('http://app.local/v1/ai/chat', { method: 'POST', body: '{}' }));
    const reader = streamRes.body!.getReader();
    await reader.read();
    await reader.cancel('stopped');
    expect(cancelSpy).toHaveBeenCalled();

    // Streaming error propagates to downstream reader
    mockFetch.mockResolvedValueOnce(
      new Response(
        new ReadableStream<Uint8Array>({
          pull() {
            throw new Error('upstream reset');
          },
        }),
        { status: 200, headers: { 'content-type': 'text/event-stream' } },
      ),
    );
    const errStreamRes = await handler(new Request('http://app.local/v1/ai/chat', { method: 'POST', body: '{}' }));
    await expect(errStreamRes.body!.getReader().read()).rejects.toThrow('upstream reset');
  });

  it('covers node proxy headersSent guard, raw body error propagation, client close, stream error, and arrayBuffer fallback', async () => {
    // headersSent guard on error response
    const mockFetch = jest.fn<typeof fetch>().mockResolvedValue(new Response('fail', { status: 500 }));
    const handler = createNodeProxyHandler({
      baseUrl: 'http://token-svc:3001',
      apiKey: 'tok_admin_secret',
      fetch: mockFetch,
    });
    const sentMock = createMockNodeResponse();
    Object.assign(sentMock.res, { headersSent: true });
    await handler(
      Object.assign(Readable.from([]), { method: 'GET', url: '/v1/orgs', headers: {} }) as unknown as NodeProxyRequest,
      sentMock.res,
    );
    expect(sentMock.isEnded()).toBe(true);

    // Non-PayloadTooLargeError from request stream propagates cleanly
    const brokenReq = Object.assign(
      new Readable({
        read() {
          this.destroy(new Error('socket hang up'));
        },
      }),
      { method: 'POST', url: '/v1/orgs', headers: {} },
    ) as unknown as NodeProxyRequest;
    await expect(handler(brokenReq, createMockNodeResponse().res)).rejects.toThrow('socket hang up');

    // Client close before upstream responds aborts and returns silently
    const closeMock = createMockNodeResponse();
    mockFetch.mockImplementationOnce(async (_url, init) => {
      await new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new Error('aborted')));
        setImmediate(() => closeMock.res.emit('close'));
      });
      return new Response('never');
    });
    await handler(
      Object.assign(Readable.from([]), { method: 'GET', url: '/v1/orgs', headers: {} }) as unknown as NodeProxyRequest,
      closeMock.res,
    );

    // Upstream stream error ends response cleanly
    mockFetch.mockResolvedValueOnce(
      new Response(
        new ReadableStream<Uint8Array>({
          start(controller) {
            controller.error(new Error('boom'));
          },
        }),
        { status: 200, headers: { 'content-type': 'text/csv' } },
      ),
    );
    const streamErrRes = createMockNodeResponse();
    await handler(
      Object.assign(Readable.from([]), { method: 'GET', url: '/v1/admin/organizations/o1/usage.csv', headers: {} }) as unknown as NodeProxyRequest,
      streamErrRes.res,
    );
    expect(streamErrRes.res.destroyed || streamErrRes.res.writableEnded).toBe(true);

    // Minimal response without write/once uses arrayBuffer fallback
    mockFetch.mockResolvedValueOnce(new Response('buffered-ok', { status: 200 }));
    let endedBuf: Buffer | undefined;
    const minimalRes = {
      statusCode: 200,
      headersSent: false,
      setHeader: jest.fn(),
      end: jest.fn((b?: Buffer) => {
        endedBuf = b;
      }),
    } as unknown as ServerResponse;
    await handler(
      Object.assign(Readable.from([]), { method: 'GET', url: '/v1/orgs', headers: {} }) as unknown as NodeProxyRequest,
      minimalRes,
    );
    expect(endedBuf?.toString('utf8')).toBe('buffered-ok');
  });
});
