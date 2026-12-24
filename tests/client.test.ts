import { describe, expect, it, jest } from '@jest/globals';
import {
  BillingModeENUM,
  CreditBillingPeriodENUM,
  TokenApiKeyScopeENUM,
  TokenBillingExportStatusENUM,
  TokenSvcApiError,
  createTokenSvcClient,
} from '../src/index.js';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('TokenSvcClient', () => {
  it('rejects empty baseUrl', () => {
    expect(() => createTokenSvcClient({ baseUrl: '' })).toThrow('non-empty baseUrl');
  });

  it('sends no auth header for health probes', async () => {
    const mockFetch = jest.fn<typeof fetch>().mockImplementation(async () => jsonResponse({ status: 'ok' }));
    const client = createTokenSvcClient({
      baseUrl: 'http://token-svc:3001/',
      adminKey: 'tok_admin_secret',
      fetch: mockFetch,
    });

    await expect(client.health.healthz()).resolves.toEqual({ status: 'ok' });
    await expect(client.health.readyz()).resolves.toEqual({ status: 'ok' });

    const [url, init] = mockFetch.mock.calls[0];
    expect(url).toBe('http://token-svc:3001/healthz');
    expect(init?.headers).toEqual({ Accept: 'application/json' });
  });

  it('auto-detects X-Admin-Key vs Bearer tok_live_* and prefers org apiKey for usage.record', async () => {
    const mockFetch = jest.fn<typeof fetch>().mockImplementation(async () => jsonResponse({ items: [], nextCursor: null }));

    const adminClient = createTokenSvcClient({
      baseUrl: 'http://token-svc:3001',
      apiKey: 'tok_admin_abc123',
      fetch: mockFetch,
    });
    await adminClient.orgs.list({ limit: 25, cursor: 'cur_1' });
    expect(mockFetch.mock.calls[0][0]).toBe('http://token-svc:3001/v1/admin/organizations?limit=25&cursor=cur_1');
    expect((mockFetch.mock.calls[0][1]?.headers as Record<string, string>)['X-Admin-Key']).toBe('tok_admin_abc123');

    const dualClient = createTokenSvcClient({
      baseUrl: 'http://token-svc:3001',
      adminKey: 'tok_admin_abc123',
      apiKey: 'tok_live_orgkey123',
      fetch: mockFetch,
    });
    await dualClient.usage.record({
      name: 'chat',
      occurredAt: '2026-06-01T00:00:00.000Z',
      llm: 'anthropic',
      model: 'claude-sonnet-5-6',
      inputTokens: '100',
      outputTokens: '50',
    });
    const recordHeaders = mockFetch.mock.calls[1][1]?.headers as Record<string, string>;
    expect(recordHeaders['Authorization']).toBe('Bearer tok_live_orgkey123');
    expect(recordHeaders['X-Admin-Key']).toBeUndefined();

    await dualClient.orgs.get('org-1');
    const orgHeaders = mockFetch.mock.calls[2][1]?.headers as Record<string, string>;
    expect(orgHeaders['X-Admin-Key']).toBe('tok_admin_abc123');
  });

  it('merges dynamic getHeaders()', async () => {
    const mockFetch = jest.fn<typeof fetch>().mockResolvedValue(jsonResponse({ items: [], nextCursor: null }));
    const client = createTokenSvcClient({
      baseUrl: 'http://proxy.local',
      getHeaders: async () => ({ Authorization: 'Bearer session-jwt' }),
      fetch: mockFetch,
    });

    await client.catalog.listLlms();
    const headers = mockFetch.mock.calls[0][1]?.headers as Record<string, string>;
    expect(headers['Authorization']).toBe('Bearer session-jwt');
  });

  it('covers orgs, apiKeys, catalog, usage, budget, and exports routes', async () => {
    const calls: Array<{ url: string; method: string; body: unknown }> = [];
    const mockFetch = jest.fn<typeof fetch>().mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString();
      const method = init?.method ?? 'GET';
      const body = typeof init?.body === 'string' ? JSON.parse(init.body) : undefined;
      calls.push({ url, method, body });
      if (method === 'DELETE') return new Response(null, { status: 204 });
      return jsonResponse({ ok: true });
    });

    const client = createTokenSvcClient({
      baseUrl: 'http://token-svc:3001',
      adminKey: 'tok_admin_test',
      fetch: mockFetch,
    });

    await client.orgs.create({ name: 'Acme', currency: 'USD' });
    await client.orgs.update('org/1', { isActive: false });
    await client.orgs.getWebhooks('org-1');
    await client.orgs.updateWebhooks('org-1', { alertWebhookUrl: 'https://hooks.example.com/a' });
    await client.orgs.listUsage('org-1', { llm: 'anthropic', limit: 10 });
    await client.apiKeys.listOrgKeys('org-1');
    await client.apiKeys.createOrgKey('org-1', { name: 'prod' });
    await expect(client.apiKeys.revokeOrgKey('org-1', 'key-1')).resolves.toBeUndefined();
    await client.apiKeys.listAdminKeys();
    await client.apiKeys.createAdminKey({ name: 'ops' });
    await expect(client.apiKeys.revokeAdminKey('adm-1')).resolves.toBeUndefined();
    await client.catalog.listModels({ llm: 'openai', includeInactive: true });
    await client.catalog.listCapabilities({ provider: 'openai', modelSlug: 'gpt-4o' });
    await client.catalog.createLlm({ slug: 'anthropic', displayName: 'Anthropic' });
    await client.catalog.createModel({ llmSlug: 'anthropic', slug: 'claude', displayName: 'Claude' });
    await client.catalog.listModelPrices('m-1');
    await client.catalog.setModelPrice('m-1', {
      inputMicroCentsPerToken: '100',
      outputMicroCentsPerToken: '200',
      cacheWriteMicroCentsPerToken: '0',
      cacheReadMicroCentsPerToken: '0',
    });
    await client.usage.recordAdmin({
      orgId: 'org-1',
      name: 'job',
      occurredAt: '2026-06-01T00:00:00.000Z',
      llm: 'anthropic',
      model: 'claude',
      inputTokens: '10',
      outputTokens: '5',
      billable: false,
    });
    await client.usage.getRollups('org-1', { from: '2026-06-01', to: '2026-06-30' });
    await client.usage.getBreakdown('org-1', { from: '2026-06-01', to: '2026-06-30', by: 'MODEL' });
    await client.usage.getCrossOrgCostSummary({ asOf: '2026-06-15T00:00:00.000Z', limit: 5 });
    await client.budget.check('org-1');
    await client.budget.getBalance('org-1');
    await client.budget.estimate('org-1', {
      llm: 'anthropic',
      model: 'claude',
      estimate: { inputTokens: '100', outputTokens: '50' },
    });
    await client.budget.getPolicy('org-1');
    await client.budget.updatePolicy('org-1', {
      billingMode: BillingModeENUM.PREPAID,
      billingPeriod: CreditBillingPeriodENUM.MONTHLY,
      allotmentCredits: '1000',
    });
    await client.budget.grant('org-1', {
      amountCredits: '500',
      reason: 'top-up',
      idempotencyKey: 'idem-1',
      actorUserId: '00000000-0000-4000-8000-000000000001',
    });
    await client.budget.reserve('org-1', { amountCreditsMicro: '1000', idempotencyKey: 'res-1' });
    await client.budget.release('org-1', { reservationId: 'r-1' });
    await client.budget.consume('org-1', { reservationId: 'r-1' });
    await client.budget.extend('org-1', { reservationId: 'r-1' });
    await client.exports.list({ orgId: 'org-1', status: TokenBillingExportStatusENUM.DELIVERED });
    await client.exports.trigger('org-1', { period: '2026-05' });
    await client.exports.createSignedDownloadUrl('org-1', 'exp-1');

    expect(TokenApiKeyScopeENUM.ORG).toBe('ORG');
    expect(calls.find((c) => c.method === 'PATCH')?.url).toBe(
      'http://token-svc:3001/v1/admin/organizations/org%2F1',
    );
    expect(calls.some((c) => c.url.endsWith('/v1/admin/organizations/org-1/exports/exp-1/signed-url'))).toBe(true);
    expect(calls.length).toBe(34);
  });

  it('throws TokenSvcApiError on non-2xx responses', async () => {
    const mockFetch = jest.fn<typeof fetch>().mockResolvedValue(
      jsonResponse({ message: ['bad field'], code: 'VALIDATION_ERROR', field: 'name' }, 422),
    );
    const client = createTokenSvcClient({
      baseUrl: 'http://token-svc:3001',
      adminKey: 'tok_admin_test',
      fetch: mockFetch,
    });

    await expect(client.orgs.create({ name: '' })).rejects.toMatchObject({
      name: 'TokenSvcApiError',
      status: 422,
      code: 'VALIDATION_ERROR',
      field: 'name',
      message: 'bad field',
    });
  });

  it('handles non-JSON error body cleanly', async () => {
    const mockFetch = jest.fn<typeof fetch>().mockResolvedValue(new Response('Bad Gateway', { status: 502 }));
    const client = createTokenSvcClient({ baseUrl: 'http://token-svc:3001', fetch: mockFetch });

    try {
      await client.health.readyz();
      throw new Error('expected error');
    } catch (err) {
      expect(err).toBeInstanceOf(TokenSvcApiError);
      expect((err as TokenSvcApiError).status).toBe(502);
      expect((err as TokenSvcApiError).message).toBe('Bad Gateway');
    }
  });
});
