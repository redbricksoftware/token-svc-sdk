import { describe, expect, it, jest } from '@jest/globals';
import {
  BillingModeENUM,
  BillingTargetTypeENUM,
  ChargeCadenceENUM,
  ChargeKindENUM,
  CreditBillingPeriodENUM,
  CreditRateCardStatusENUM,
  MeterAggregationENUM,
  MeterCapWindowENUM,
  PricingModelENUM,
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

    await dualClient.budget.getBalance('org-1');
    const balanceHeaders = mockFetch.mock.calls[3][1]?.headers as Record<string, string>;
    expect(balanceHeaders['Authorization']).toBe('Bearer tok_live_orgkey123');
    expect(balanceHeaders['X-Admin-Key']).toBeUndefined();

    await dualClient.budget.estimate('org-1', {
      llm: 'anthropic',
      model: 'claude-sonnet-5-6',
      estimate: { inputTokens: '10', outputTokens: '5' },
    });
    const estimateHeaders = mockFetch.mock.calls[4][1]?.headers as Record<string, string>;
    expect(estimateHeaders['Authorization']).toBe('Bearer tok_live_orgkey123');
    expect(estimateHeaders['X-Admin-Key']).toBeUndefined();

    await dualClient.credit.listPublicRateCards();
    const rateCardHeaders = mockFetch.mock.calls[5][1]?.headers as Record<string, string>;
    expect(rateCardHeaders['Authorization']).toBe('Bearer tok_live_orgkey123');
    expect(rateCardHeaders['X-Admin-Key']).toBeUndefined();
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
    await client.usage.recordBatch({ events: [] });
    await client.usage.recordAdminBatch({ events: [] });
    await client.budget.setMetering('org-1', { metered: false, reason: 'trial override' });
    await client.budget.listGrants('org-1', { limit: 20, cursor: 'g1' });
    await client.credit.getPeg();
    await client.credit.setPeg({ creditValueMicroCents: '990000', effectiveFrom: '2026-06-01T00:00:00.000Z' });
    await client.credit.listRateCards({ status: CreditRateCardStatusENUM.PUBLISHED, llmSlug: 'anthropic' });
    await client.credit.getRateCard('rc-1');
    await client.credit.createRateCard({
      slug: 'default-claude',
      version: '1.0',
      llmSlug: 'anthropic',
      modelSlug: 'claude',
      inPerCredit: 3000,
      outPerCredit: 600,
      cacheReadPerCredit: 30000,
      cacheWritePerCredit: 2400,
    });
    await client.credit.updateRateCard('rc-1', { expectedRevision: 1, inPerCredit: 2500 });
    await expect(client.credit.deleteRateCard('rc-1')).resolves.toBeUndefined();
    await client.credit.publishRateCard('rc-1', { expectedRevision: 2 });
    await client.credit.retireRateCard('rc-1');
    await client.credit.getRateCardMarginReadout('rc-1');
    await client.credit.listPublicRateCards();
    await client.credit.getReconciliation({ orgId: 'org-1', from: '2026-06-01', to: '2026-06-30', groupBy: 'model' });

    expect(TokenApiKeyScopeENUM.ORG).toBe('ORG');
    expect(calls.find((c) => c.method === 'PATCH' && c.url.includes('/organizations/'))?.url).toBe(
      'http://token-svc:3001/v1/admin/organizations/org%2F1',
    );
    expect(calls.some((c) => c.url.endsWith('/v1/admin/organizations/org-1/exports/exp-1/signed-url'))).toBe(true);
    expect(calls.some((c) => c.url.endsWith('/v1/admin/credit/rate-cards/rc-1/margin-readout'))).toBe(true);
    expect(calls.some((c) => c.url.includes('/v1/admin/credit/reconciliation?orgId=org-1&from=2026-06-01&to=2026-06-30&groupBy=model'))).toBe(true);
    expect(calls.length).toBe(50);
  });

  it('covers Phase 2-4 meters, fees, caps, and billingTargets namespaces', async () => {
    const calls: Array<{ url: string; method: string }> = [];
    const mockFetch = jest.fn<typeof fetch>().mockImplementation(async (input, init) => {
      const url = typeof input === 'string' ? input : input.toString();
      const method = init?.method ?? 'GET';
      calls.push({ url, method });
      if (method === 'DELETE') return new Response(null, { status: 204 });
      return jsonResponse({ ok: true });
    });
    const client = createTokenSvcClient({
      baseUrl: 'http://token-svc:3001',
      adminKey: 'tok_admin_test',
      apiKey: 'tok_live_org',
      fetch: mockFetch,
    });

    await client.meters.list();
    await client.meters.create({
      slug: 'seats',
      displayName: 'Active Seats',
      unit: 'seat',
      aggregation: MeterAggregationENUM.UNIQUE_COUNT,
    });
    await client.meters.update('m1', { displayName: 'Seats' });
    await client.meters.listRateCards('m1');
    await client.meters.createRateCard('m1', {
      version: '1.0',
      pricingModel: PricingModelENUM.GRADUATED,
      tiers: [{ upToUnitsMicro: null, unitPriceMicroCents: '1000' }],
    });
    await client.meters.publishRateCard('rc1');
    await client.meters.retireRateCard('rc1');
    await client.meters.simulateRateCard('rc1', { quantity: '2.5' });
    await client.meters.record({ meterSlug: 'seats', occurredAt: '2026-06-01T00:00:00Z', quantity: '1', subjectId: 'u1' });
    await client.meters.recordBatch({ events: [] });
    await client.meters.recordAdmin({ orgId: 'o1', meterSlug: 'hours', occurredAt: '2026-06-01T00:00:00Z', quantity: '1.5' });
    await client.meters.recordAdminBatch({ events: [] });
    await client.meters.listOrgEvents('o1', { meterSlug: 'hours', limit: 10 });
    await client.meters.voidEvent('o1', 'ev1', { reason: 'duplicate' });
    await client.meters.getOrgRatingSummary('o1', { from: '2026-06-01', to: '2026-07-01' });

    await client.fees.list('o1');
    await client.fees.create('o1', {
      kind: ChargeKindENUM.BASE_FEE,
      cadence: ChargeCadenceENUM.MONTHLY,
      sku: 'platform-base',
      name: 'Platform Base Fee',
      amountCents: '50000',
      effectiveFrom: '2026-06-01T00:00:00Z',
    });
    await client.fees.update('o1', 'f1', { amountCents: '60000' });
    await expect(client.fees.delete('o1', 'f1')).resolves.toBeUndefined();

    await client.caps.list('o1');
    await client.caps.create('o1', { meterSlug: 'seats', window: MeterCapWindowENUM.MONTH, hardCap: '100' });
    await client.caps.update('o1', 'c1', { softCap: '80' });
    await expect(client.caps.delete('o1', 'c1')).resolves.toBeUndefined();
    await client.caps.check('o1', 'seats', { additionalQuantity: '1' });
    await client.caps.checkOrg('seats', { additionalQuantity: '1' });

    await client.billingTargets.list({ orgId: 'o1' });
    await client.billingTargets.get('t1');
    await client.billingTargets.create({
      name: 'Stripe Sync',
      type: BillingTargetTypeENUM.STRIPE,
      config: { type: 'STRIPE', mode: 'BOTH', stripeCustomerId: 'cus_123' },
    });
    await client.billingTargets.update('t1', { isActive: false });
    await expect(client.billingTargets.delete('t1')).resolves.toBeUndefined();
    await client.billingTargets.preview('t1', { orgId: 'o1', from: '2026-06-01', to: '2026-07-01' });
    await client.billingTargets.submit('t1', { orgId: 'o1', from: '2026-06-01', to: '2026-07-01' });
    await client.billingTargets.listSubmissions({ targetId: 't1', orgId: 'o1' });
    await client.billingTargets.replaySubmission('s1');

    expect(calls.length).toBe(34);
    // record / recordBatch / checkOrg use Bearer tok_live_org
    const recHeaders = mockFetch.mock.calls[8][1]?.headers as Record<string, string>;
    expect(recHeaders['Authorization']).toBe('Bearer tok_live_org');
    const checkOrgCall = mockFetch.mock.calls.find(([url]) => String(url).endsWith('/v1/meters/seats/check'));
    expect((checkOrgCall?.[1]?.headers as Record<string, string>)['Authorization']).toBe('Bearer tok_live_org');
  });

  it('downloads submission CSV as text and handles empty 200 body, abort, timeout, network retries, and getHeaders override', async () => {
    const csvFetch = jest.fn<typeof fetch>().mockResolvedValue(
      new Response('SKU,Amount\nseats,150.00\n', { status: 200, headers: { 'Content-Type': 'text/csv' } }),
    );
    const csvClient = createTokenSvcClient({
      baseUrl: 'http://token-svc:3001',
      adminKey: 'tok_admin_test',
      getHeaders: () => ({ 'X-Custom': 'override' }),
      fetch: csvFetch,
    });
    await expect(csvClient.billingTargets.downloadSubmissionCsv('sub-1')).resolves.toBe('SKU,Amount\nseats,150.00\n');
    const sentHeaders = csvFetch.mock.calls[0][1]?.headers as Record<string, string>;
    expect(sentHeaders['Accept']).toBe('text/csv');
    expect(sentHeaders['X-Custom']).toBe('override');

    const emptyFetch = jest.fn<typeof fetch>().mockResolvedValue(new Response('', { status: 200 }));
    const emptyClient = createTokenSvcClient({ baseUrl: 'http://token-svc:3001', fetch: emptyFetch });
    await expect(emptyClient.health.healthz()).resolves.toBeUndefined();

    const abortCtrl = new AbortController();
    abortCtrl.abort(new Error('cancelled'));
    const abortFetch = jest.fn<typeof fetch>().mockImplementation(async (_url, init) => {
      if (init?.signal?.aborted) throw init.signal.reason;
      return jsonResponse({ status: 'ok' });
    });
    const abortClient = createTokenSvcClient({ baseUrl: 'http://token-svc:3001', fetch: abortFetch });
    await expect(abortClient.health.healthz({ signal: abortCtrl.signal })).rejects.toThrow('cancelled');

    const netRetryFetch = jest
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new TypeError('network down'))
      .mockResolvedValueOnce(jsonResponse({ status: 'ok' }));
    const netRetryClient = createTokenSvcClient({
      baseUrl: 'http://token-svc:3001',
      maxRetries: 1,
      retryBaseDelayMs: 1,
      fetch: netRetryFetch,
    });
    await expect(netRetryClient.health.readyz()).resolves.toEqual({ status: 'ok' });
    expect(netRetryFetch).toHaveBeenCalledTimes(2);
  });

  it('retries safe/idempotent requests on 429/503 honoring Retry-After and does not retry non-idempotent POSTs', async () => {
    const retryFetch = jest
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('slow down', { status: 429, headers: { 'Retry-After': '0' } }))
      .mockResolvedValueOnce(new Response('unavailable', { status: 503 }))
      .mockResolvedValueOnce(jsonResponse({ status: 'ok' }));

    const retryClient = createTokenSvcClient({
      baseUrl: 'http://token-svc:3001',
      adminKey: 'tok_admin_test',
      maxRetries: 2,
      retryBaseDelayMs: 1,
      fetch: retryFetch,
    });
    await expect(retryClient.health.readyz()).resolves.toEqual({ status: 'ok' });
    expect(retryFetch).toHaveBeenCalledTimes(3);

    const postNoIdemFetch = jest
      .fn<typeof fetch>()
      .mockResolvedValue(new Response('unavailable', { status: 503 }));
    const postClient = createTokenSvcClient({
      baseUrl: 'http://token-svc:3001',
      adminKey: 'tok_admin_test',
      maxRetries: 2,
      retryBaseDelayMs: 1,
      fetch: postNoIdemFetch,
    });
    await expect(postClient.orgs.create({ name: 'Acme' })).rejects.toBeInstanceOf(TokenSvcApiError);
    expect(postNoIdemFetch).toHaveBeenCalledTimes(1);

    const postIdemFetch = jest
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('unavailable', { status: 503 }))
      .mockResolvedValueOnce(jsonResponse({ id: 'org-1' }));
    const postIdemClient = createTokenSvcClient({
      baseUrl: 'http://token-svc:3001',
      adminKey: 'tok_admin_test',
      maxRetries: 2,
      retryBaseDelayMs: 1,
      fetch: postIdemFetch,
    });
    await expect(postIdemClient.orgs.create({ name: 'Acme' }, { idempotencyKey: 'idem-hdr-1' })).resolves.toEqual({ id: 'org-1' });
    expect(postIdemFetch).toHaveBeenCalledTimes(2);
    expect((postIdemFetch.mock.calls[0][1]?.headers as Record<string, string>)['Idempotency-Key']).toBe('idem-hdr-1');
  });

  it('supports webhook deliveries list, replay, and test ping endpoints', async () => {
    const mockFetch = jest
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse({ items: [{ id: 'del-1', status: 'DELIVERED' }], nextCursor: null }))
      .mockResolvedValueOnce(jsonResponse({ id: 'del-1', status: 'DELIVERED', attempts: 2 }))
      .mockResolvedValueOnce(jsonResponse({ delivered: true, delivery: { id: 'del-2', status: 'DELIVERED' } }));

    const client = createTokenSvcClient({
      baseUrl: 'http://token-svc:3001',
      adminKey: 'tok_admin_test',
      fetch: mockFetch,
    });

    await client.orgs.listWebhookDeliveries('org-1', { limit: 10, cursor: 'c1' });
    expect(String(mockFetch.mock.calls[0][0])).toContain(
      '/v1/admin/organizations/org-1/webhooks/deliveries?limit=10&cursor=c1',
    );

    await client.orgs.replayWebhookDelivery('org-1', 'del-1');
    expect(String(mockFetch.mock.calls[1][0])).toBe(
      'http://token-svc:3001/v1/admin/organizations/org-1/webhooks/deliveries/del-1/replay',
    );

    const ping = await client.orgs.testWebhook('org-1', { message: 'ping' });
    expect(ping.delivered).toBe(true);
    expect(String(mockFetch.mock.calls[2][0])).toBe(
      'http://token-svc:3001/v1/admin/organizations/org-1/webhooks/test',
    );
  });

  it('covers Phase 5 plans, entitlements, meter breakdown, and cross-org rating summary', async () => {
    const calls: Array<{ url: string; method: string; auth: string | null }> = [];
    const mockFetch = jest.fn<typeof fetch>().mockImplementation(async (input, init) => {
      const headers = new Headers(init?.headers);
      const url = typeof input === 'string' ? input : input.toString();
      const method = init?.method ?? 'GET';
      calls.push({ url, method, auth: headers.get('Authorization') ?? headers.get('X-Admin-Key') });
      if (method === 'DELETE') return new Response(null, { status: 204 });
      if (url.endsWith('/v1/entitlements')) {
        return jsonResponse({
          orgId: 'org-1',
          plan: { id: 'p1', slug: 'pro', name: 'Pro' },
          assignedAt: '2026-12-25T00:00:00.000Z',
          effectiveFrom: '2026-12-25T00:00:00.000Z',
          entitlements: { sso: true, maxSeats: 25 },
          meterCaps: [],
          credits: { configured: false, canProceed: true },
        });
      }
      return jsonResponse({ ok: true });
    });

    const client = createTokenSvcClient({
      baseUrl: 'http://token-svc:3001',
      adminKey: 'tok_admin_test',
      apiKey: 'tok_live_org',
      fetch: mockFetch,
    });

    await client.plans.list();
    await client.plans.get('p1');
    await client.plans.create({ slug: 'pro', name: 'Pro', entitlements: { sso: true } });
    await client.plans.update('p1', { name: 'Pro Plus' });
    await client.plans.remove('p1');
    await client.plans.getForOrg('org-1');
    await client.plans.assignToOrg('org-1', { planSlug: 'pro', applyDefaults: true });
    await client.plans.unassignFromOrg('org-1');
    await client.plans.getOrgEntitlements('org-1');

    const hasSso = await client.entitlements.hasFeature('sso');
    expect(hasSso).toBe(true);
    const hasMissing = await client.entitlements.hasFeature('auditLogs');
    expect(hasMissing).toBe(false);
    await client.entitlements.meterUsageSummary({ from: '2026-12-01', to: '2027-01-01' });
    await client.entitlements.meterUsageBreakdown({
      meterSlug: 'api-calls',
      from: '2026-12-01',
      to: '2027-01-01',
      granularity: 'hour',
      groupBy: 'region',
    });

    await client.meters.orgMeterBreakdown('org-1', {
      meterSlug: 'api-calls',
      from: '2026-12-01',
      to: '2027-01-01',
      granularity: 'day',
      groupBy: 'subjectId',
    });
    await client.meters.crossOrgRatingSummary({ from: '2026-12-01', to: '2027-01-01', onlyActive: true });

    expect(calls.some((c) => c.method === 'PUT' && c.url.endsWith('/v1/admin/organizations/org-1/plan'))).toBe(true);
    expect(
      calls.some(
        (c) =>
          c.auth === 'Bearer tok_live_org' &&
          c.url.includes('/v1/meter-usage/breakdown?meterSlug=api-calls&from=2026-12-01&to=2027-01-01&granularity=hour&groupBy=region'),
      ),
    ).toBe(true);
    expect(
      calls.some((c) => c.url.includes('/v1/admin/rating/cross-org-summary?from=2026-12-01&to=2027-01-01&onlyActive=true')),
    ).toBe(true);
  });

  it('groups usage by a metadata key', async () => {
    const mockFetch = jest.fn<typeof fetch>().mockImplementation(async () => jsonResponse({ items: [] }));
    const client = createTokenSvcClient({ baseUrl: 'http://token-svc:3001', adminKey: 'tok_admin_x', fetch: mockFetch });
    const window = { from: '2026-12-01', to: '2027-01-01' };
    await client.usage.getByMetadata('org/1', { key: 'project', ...window });
    await client.usage.getByMetadata('org-1', { key: 'project', ...window, limit: 5, distinctKey: 'session', filterKey: 'team', filterValue: 'a&b', splitBy: 'MODEL' });
    // @ts-expect-error a filter needs both halves
    void (() => client.usage.getByMetadata('org-1', { key: 'project', ...window, filterKey: 'team' }));
    expect(mockFetch.mock.calls.map((c) => String(c[0]))).toEqual([
      'http://token-svc:3001/v1/admin/usage/org%2F1/by-metadata?key=project&from=2026-12-01&to=2027-01-01',
      'http://token-svc:3001/v1/admin/usage/org-1/by-metadata?key=project&from=2026-12-01&to=2027-01-01&limit=5&distinctKey=session&filterKey=team&filterValue=a%26b&splitBy=MODEL',
    ]);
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

  it('does not retry deterministic 429 cap-exceeded errors, but retries generic 429', async () => {
    const mockFetch = jest
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        jsonResponse(
          { statusCode: 429, code: 'METER_HARD_CAP_EXCEEDED', message: 'Hard cap exceeded' },
          429,
        ),
      )
      .mockResolvedValueOnce(jsonResponse({ message: 'rate limited' }, 429))
      .mockResolvedValueOnce(jsonResponse({ id: 'ev-ok', replayed: false, meterSlug: 'api' }, 201));

    const client = createTokenSvcClient({
      baseUrl: 'http://token-svc:3001',
      apiKey: 'tok_live_test',
      maxRetries: 3,
      retryBaseDelayMs: 1,
      fetch: mockFetch,
    });

    await expect(
      client.meters.record(
        { meterSlug: 'api', occurredAt: '2026-12-25T00:00:00.000Z', quantity: '1', idempotencyKey: 'k1' },
      ),
    ).rejects.toMatchObject({ status: 429, code: 'METER_HARD_CAP_EXCEEDED' });
    expect(mockFetch).toHaveBeenCalledTimes(1);

    const res = await client.meters.record({
      meterSlug: 'api',
      occurredAt: '2026-12-25T00:00:00.000Z',
      quantity: '1',
      idempotencyKey: 'k2',
    });
    expect(res).toMatchObject({ id: 'ev-ok' });
    expect(mockFetch).toHaveBeenCalledTimes(3);
  });

  it('sends exports.trigger period in query string, types catalog.listCapabilities as object, and uses redirect: manual', async () => {
    const mockFetch = jest
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse({ id: 'exp-1', status: 'PENDING' }))
      .mockResolvedValueOnce(jsonResponse({ provider: 'openai', modelSlug: 'gpt-4o', supportsVision: true }));

    const client = createTokenSvcClient({
      baseUrl: 'http://token-svc:3001',
      adminKey: 'tok_admin_test',
      fetch: mockFetch,
    });

    await client.exports.trigger('org-1', { period: '2026-12' });
    const [triggerUrl, triggerInit] = mockFetch.mock.calls[0];
    expect(String(triggerUrl)).toBe(
      'http://token-svc:3001/v1/admin/organizations/org-1/billing-export/run?period=2026-12',
    );
    expect(triggerInit?.body).toBeUndefined();
    expect(triggerInit?.redirect).toBe('manual');

    const cap = await client.catalog.listCapabilities({ provider: 'openai', modelSlug: 'gpt-4o' });
    expect(cap).toMatchObject({ provider: 'openai', modelSlug: 'gpt-4o' });
    expect(mockFetch.mock.calls[1][1]?.redirect).toBe('manual');
  });

  it('handles HTTP-date Retry-After headers, pre-aborted AbortSignal, and dynamic getHeaders', async () => {
    const pastDate = new Date(Date.now() - 1000).toUTCString();
    const mockFetch = jest
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('busy', { status: 429, headers: { 'Retry-After': pastDate } }))
      .mockResolvedValueOnce(jsonResponse({ status: 'ok' }));

    const client = createTokenSvcClient({
      baseUrl: 'http://token-svc:3001',
      getHeaders: async () => ({ 'X-Trace': 't1' }),
      maxRetries: 1,
      retryBaseDelayMs: 1,
      fetch: mockFetch,
    });

    await expect(client.orgs.list()).resolves.toEqual({ status: 'ok' });
    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(new Headers(mockFetch.mock.calls[0][1]?.headers).get('x-trace')).toBe('t1');

    const ctrl = new AbortController();
    ctrl.abort(new Error('cancelled'));
    await expect(client.health.readyz({ signal: ctrl.signal })).rejects.toThrow();
  });

  it('supports features CRUD and ai status/settings/proposals helpers', async () => {
    const calls: Array<{ url: string; method: string }> = [];
    const mockFetch = jest.fn<typeof fetch>().mockImplementation(async (input, init) => {
      const url = String(input);
      calls.push({ url, method: init?.method ?? 'GET' });
      if (init?.method === 'DELETE' && url.includes('/features/')) {
        return new Response(null, { status: 204 });
      }
      return jsonResponse({ ok: true, id: 'id-1', status: 'cancelled' });
    });

    const client = createTokenSvcClient({
      baseUrl: 'http://token-svc:3001',
      adminKey: 'adm_key',
      fetch: mockFetch,
    });

    await client.features.list();
    await client.features.get('f/1');
    await client.features.create({ key: 'regions', name: 'Regions', valueType: 'multi_select', options: ['us', 'eu'], defaultValue: ['us'] });
    await client.features.update('f/1', { name: 'Regions v2' });
    await client.features.delete('f/1');

    await client.ai.status();
    await client.ai.getSettings();
    await client.ai.updateSettings({ enabled: true, provider: 'openai', model: 'gpt-4o-mini' });
    await client.ai.getProposal('p/1');
    await client.ai.confirmProposal('p/1');
    await client.ai.cancelProposal('p/1');

    expect(calls.map((c) => `${c.method} ${new URL(c.url).pathname}`)).toEqual([
      'GET /v1/admin/features',
      'GET /v1/admin/features/f%2F1',
      'POST /v1/admin/features',
      'PATCH /v1/admin/features/f%2F1',
      'DELETE /v1/admin/features/f%2F1',
      'GET /v1/ai/status',
      'GET /v1/admin/ai/settings',
      'PUT /v1/admin/ai/settings',
      'GET /v1/admin/ai/proposals/p%2F1',
      'POST /v1/admin/ai/proposals/p%2F1/confirm',
      'DELETE /v1/admin/ai/proposals/p%2F1',
    ]);
  });

  it('supports org hierarchy, encryption-key rotation, and org-scoped credit/lease endpoints', async () => {
    const calls: Array<{ method: string; path: string; auth: string | null; adminKey: string | null }> = [];
    const mockFetch = jest.fn<typeof fetch>().mockImplementation(async (input, init) => {
      const headers = new Headers(init?.headers);
      calls.push({
        method: init?.method ?? 'GET',
        path: new URL(String(input)).pathname,
        auth: headers.get('authorization'),
        adminKey: headers.get('x-admin-key'),
      });
      return jsonResponse({ ok: true });
    });

    const client = createTokenSvcClient({
      baseUrl: 'http://token-svc:3001',
      apiKey: 'tok_live_runtime',
      adminKey: 'tok_admin_master',
      fetch: mockFetch,
    });

    await client.orgs.reparent('o/1', { parentOrgId: 'parent-1' });
    await client.orgs.getTree('o/1');
    await client.orgs.listDescendants('o/1');
    await client.orgs.getEncryptionKeyStatus('o/1');
    await client.orgs.rotateEncryptionKey('o/1');
    await client.budget.reserveOrg('o/1', { amountCreditsMicro: '10', idempotencyKey: 'k1' });
    await client.budget.releaseOrg('o/1', { reservationId: 'r1' });
    await client.budget.consumeOrg('o/1', { reservationId: 'r1', actualCreditsMicro: '5' });
    await client.budget.extendOrg('o/1', { reservationId: 'r1', ttlMs: 30_000 });
    await client.budget.acquireLease('o/1', {
      amountCreditsMicro: '100',
      ttlMs: 30_000,
      instanceId: 'inst-1',
      idempotencyKey: 'l1',
    });
    await client.budget.renewLease('o/1', 'lease/1', {
      spentCreditsMicro: '10',
      nextAmountCreditsMicro: '100',
      ttlMs: 30_000,
    });

    expect(calls.map((c) => `${c.method} ${c.path}`)).toEqual([
      'POST /v1/admin/organizations/o%2F1/reparent',
      'GET /v1/admin/organizations/o%2F1/tree',
      'GET /v1/admin/organizations/o%2F1/descendants',
      'GET /v1/organizations/o%2F1/encryption-key',
      'POST /v1/organizations/o%2F1/encryption-key/rotate',
      'POST /v1/organizations/o%2F1/credit/reserve',
      'POST /v1/organizations/o%2F1/credit/release',
      'POST /v1/organizations/o%2F1/credit/consume',
      'POST /v1/organizations/o%2F1/credit/extend',
      'POST /v1/organizations/o%2F1/credit/lease',
      'POST /v1/organizations/o%2F1/credit/lease/lease%2F1/renew',
    ]);
    // Admin routes use X-Admin-Key
    expect(calls[0].adminKey).toBe('tok_admin_master');
    // authKind: 'org' routes prefer Bearer tok_live_* even when adminKey is also configured
    for (let i = 5; i < calls.length; i++) {
      expect(calls[i].auth).toBe('Bearer tok_live_runtime');
      expect(calls[i].adminKey).toBeNull();
    }
  });

  it('covers non-tok_live apiKey fallback, custom headers, Retry-After numeric/invalid, idempotencyKey header retry, mid-sleep abort, and toApiError fallback', async () => {
    const cancelSpy = jest.fn(async () => undefined);
    const mockFetch = jest
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(new ReadableStream({ cancel: cancelSpy }), {
          status: 503,
          headers: { 'Retry-After': '0.001' },
        }),
      )
      .mockResolvedValueOnce(
        new Response('busy', { status: 429, headers: { 'Retry-After': 'not-a-date' } }),
      )
      .mockResolvedValueOnce(jsonResponse({ ok: true }))
      .mockResolvedValueOnce(jsonResponse({ code: 42, field: 99 }, 400));

    const client = createTokenSvcClient({
      baseUrl: 'http://token-svc:3001',
      apiKey: 'legacy_admin_key_value',
      maxRetries: 2,
      retryBaseDelayMs: 1,
      fetch: mockFetch,
    });

    await expect(
      client.orgs.create(
        { name: 'acme' },
        { idempotencyKey: 'hdr-idem-1', headers: { 'X-Custom': 'yes' } },
      ),
    ).resolves.toEqual({ ok: true });
    expect(mockFetch).toHaveBeenCalledTimes(3);
    expect(cancelSpy).toHaveBeenCalled();
    const firstHeaders = new Headers(mockFetch.mock.calls[0][1]?.headers);
    expect(firstHeaders.get('x-admin-key')).toBe('legacy_admin_key_value');
    expect(firstHeaders.get('idempotency-key')).toBe('hdr-idem-1');
    expect(firstHeaders.get('x-custom')).toBe('yes');

    // toApiError falls back when message/code/field are absent or non-string
    await expect(client.health.readyz()).rejects.toMatchObject({
      name: 'TokenSvcApiError',
      status: 400,
      code: 'UNKNOWN',
      field: null,
      message: 'token-svc returned HTTP 400',
    });

    // Mid-retry abort cancels sleep immediately
    const ctrl = new AbortController();
    const sleepFetch = jest.fn<typeof fetch>().mockResolvedValue(
      new Response('slow retry', { status: 503, headers: { 'Retry-After': '10' } }),
    );
    const slowClient = createTokenSvcClient({
      baseUrl: 'http://token-svc:3001',
      maxRetries: 2,
      fetch: sleepFetch,
    });
    const reqPromise = slowClient.health.readyz({ signal: ctrl.signal });
    await new Promise((r) => setTimeout(r, 15));
    ctrl.abort(new Error('abort-during-backoff'));
    await expect(reqPromise).rejects.toThrow('abort-during-backoff');

    // Caller abort mid-fetch propagates through combineSignals listener
    const midFetchCtrl = new AbortController();
    const midFetch = jest.fn<typeof fetch>().mockImplementation(async (_url, init) => {
      await new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
      });
      return jsonResponse({});
    });
    const midClient = createTokenSvcClient({ baseUrl: 'http://token-svc:3001', maxRetries: 0, fetch: midFetch });
    const midReq = midClient.health.readyz({ signal: midFetchCtrl.signal });
    await new Promise((r) => setTimeout(r, 10));
    midFetchCtrl.abort(new Error('abort-in-flight'));
    await expect(midReq).rejects.toThrow('abort-in-flight');
  });
});
