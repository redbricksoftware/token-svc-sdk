import { describe, expect, it, jest } from '@jest/globals';
import { Readable } from 'node:stream';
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

  const res = {
    headersSent: false,
    set statusCode(val: number) {
      statusCode = val;
    },
    get statusCode() {
      return statusCode;
    },
    setHeader(name: string, value: string) {
      headers[name.toLowerCase()] = value;
    },
    end(chunk?: string | Buffer) {
      if (chunk !== undefined) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      ended = true;
    },
  } as unknown as ServerResponse;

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

  it('rejects malformed percent encoding with 400', () => {
    expect(validateAndStripProxyPath('/admin/token-svc/%ZZ', '/admin/token-svc')).toEqual({
      ok: false,
      status: 400,
      message: 'malformed path encoding',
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
});
