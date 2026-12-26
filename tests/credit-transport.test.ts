import { describe, expect, it, jest } from '@jest/globals';
import {
  BillingModeENUM,
  createTokenSvcClient,
  HttpCreditTransport,
  TokenSvcCreditGate,
  TokenSvcCreditLeaseManager,
  type LeaseCreditResponseDTO,
  type ReserveCreditResponseDTO,
} from '../src/index.js';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function makeReserveRes(overrides: Partial<ReserveCreditResponseDTO> = {}): ReserveCreditResponseDTO {
  return {
    configured: true,
    canProceed: true,
    reservationId: 'res-1',
    blockedBy: null,
    boundWindow: null,
    billingMode: BillingModeENUM.PREPAID,
    allotmentCredits: '1000',
    grantedCredits: '1000',
    spentCredits: '0',
    heldCredits: '100',
    remainingCredits: '900',
    overageCapCredits: null,
    effectiveLimitCredits: '1000',
    ...overrides,
  };
}

function makeLeaseRes(overrides: Partial<LeaseCreditResponseDTO> = {}): LeaseCreditResponseDTO {
  return {
    ...makeReserveRes(),
    expiresAt: new Date(Date.now() + 60_000).toISOString(),
    leaseTtlMs: 60_000,
    ...overrides,
  };
}

describe('HttpCreditTransport', () => {
  it('routes org-mode calls (default) to /v1/organizations/:orgId/credit/* with Bearer auth and /v1/usage', async () => {
    const calls: Array<{ method: string; url: string; auth: string | null; adminKey: string | null; body: unknown }> = [];
    const mockFetch = jest.fn<typeof fetch>().mockImplementation(async (input, init) => {
      const headers = new Headers(init?.headers);
      calls.push({
        method: init?.method ?? 'GET',
        url: String(input),
        auth: headers.get('authorization'),
        adminKey: headers.get('x-admin-key'),
        body: init?.body ? JSON.parse(String(init.body)) : undefined,
      });
      return jsonResponse({ ok: true });
    });

    const client = createTokenSvcClient({
      baseUrl: 'http://token-svc:3001',
      apiKey: 'tok_live_runtime',
      adminKey: 'tok_admin_should_not_be_used_for_org',
      fetch: mockFetch,
    });
    const transport = new HttpCreditTransport(client);

    await transport.reserve('org/1', { amountCreditsMicro: '500', idempotencyKey: 'r1' });
    await transport.consume('org/1', { reservationId: 'res-1', actualCreditsMicro: '400' });
    await transport.release('org/1', { reservationId: 'res-1' });
    await transport.extend('org/1', { reservationId: 'res-1', ttlMs: 30_000 });
    await transport.acquireLease('org/1', {
      amountCreditsMicro: '1000',
      ttlMs: 30_000,
      instanceId: 'inst-1',
      idempotencyKey: 'l1',
    });
    await transport.renewLease('org/1', 'lease/1', {
      spentCreditsMicro: '250',
      nextAmountCreditsMicro: '1000',
      ttlMs: 30_000,
    });
    await transport.recordUsage('org/1', {
      name: 'llm-call',
      occurredAt: '2026-12-26T00:00:00.000Z',
      llm: 'openai',
      model: 'gpt-4o',
      inputTokens: '10',
      outputTokens: '5',
      idempotencyKey: 'u1',
    });

    expect(calls.map((c) => `${c.method} ${new URL(c.url).pathname}`)).toEqual([
      'POST /v1/organizations/org%2F1/credit/reserve',
      'POST /v1/organizations/org%2F1/credit/consume',
      'POST /v1/organizations/org%2F1/credit/release',
      'POST /v1/organizations/org%2F1/credit/extend',
      'POST /v1/organizations/org%2F1/credit/lease',
      'POST /v1/organizations/org%2F1/credit/lease/lease%2F1/renew',
      'POST /v1/usage',
    ]);

    for (let i = 0; i < 6; i++) {
      expect(calls[i].auth).toBe('Bearer tok_live_runtime');
      expect(calls[i].adminKey).toBeNull();
    }
    expect(calls[6].body).not.toHaveProperty('orgId');
  });

  it('routes admin-mode calls to /v1/admin/organizations/:orgId/credit/* and injects orgId into recordUsage', async () => {
    const calls: Array<{ method: string; url: string; adminKey: string | null; body: unknown }> = [];
    const mockFetch = jest.fn<typeof fetch>().mockImplementation(async (input, init) => {
      const headers = new Headers(init?.headers);
      calls.push({
        method: init?.method ?? 'GET',
        url: String(input),
        adminKey: headers.get('x-admin-key'),
        body: init?.body ? JSON.parse(String(init.body)) : undefined,
      });
      return jsonResponse({ ok: true });
    });

    const client = createTokenSvcClient({
      baseUrl: 'http://token-svc:3001',
      adminKey: 'tok_admin_secret',
      fetch: mockFetch,
    });
    const transport = new HttpCreditTransport(client, { mode: 'admin' });

    await transport.reserve('org-1', { amountCreditsMicro: '500', idempotencyKey: 'r1' });
    await transport.consume('org-1', { reservationId: 'res-1', actualCreditsMicro: '400' });
    await transport.release('org-1', { reservationId: 'res-1' });
    await transport.extend('org-1', { reservationId: 'res-1', ttlMs: 30_000 });
    await transport.acquireLease('org-1', {
      amountCreditsMicro: '1000',
      ttlMs: 30_000,
      instanceId: 'inst-1',
      idempotencyKey: 'l1',
    });
    await transport.renewLease('org-1', 'lease-1', {
      spentCreditsMicro: '250',
      nextAmountCreditsMicro: '1000',
      ttlMs: 30_000,
    });
    await transport.recordUsage('org-1', {
      name: 'llm-call',
      occurredAt: '2026-12-26T00:00:00.000Z',
      llm: 'openai',
      model: 'gpt-4o',
      inputTokens: '10',
      outputTokens: '5',
      idempotencyKey: 'u1',
    });

    expect(calls.map((c) => `${c.method} ${new URL(c.url).pathname}`)).toEqual([
      'POST /v1/admin/organizations/org-1/credit/reserve',
      'POST /v1/admin/organizations/org-1/credit/consume',
      'POST /v1/admin/organizations/org-1/credit/release',
      'POST /v1/admin/organizations/org-1/credit/extend',
      'POST /v1/organizations/org-1/credit/lease',
      'POST /v1/organizations/org-1/credit/lease/lease-1/renew',
      'POST /v1/admin/usage',
    ]);
    for (const c of calls) {
      expect(c.adminKey).toBe('tok_admin_secret');
    }
    expect(calls[6].body).toMatchObject({ orgId: 'org-1', name: 'llm-call' });
  });

  it('integrates end-to-end with TokenSvcCreditGate and TokenSvcCreditLeaseManager', async () => {
    const mockFetch = jest
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse(makeLeaseRes({ reservationId: 'lease-e2e' })))
      .mockResolvedValueOnce(jsonResponse({ consumed: true, status: 'consumed' }));

    const client = createTokenSvcClient({
      baseUrl: 'http://token-svc:3001',
      apiKey: 'tok_live_e2e',
      fetch: mockFetch,
    });
    const gate = new TokenSvcCreditGate({
      transport: new HttpCreditTransport(client),
      failureMode: 'fail-closed',
    });
    const manager = new TokenSvcCreditLeaseManager({
      gate,
      leaseChunkMicro: 50_000_000n,
    });

    const h1 = await manager.authorize('org-e2e', '10000000');
    const h2 = await manager.authorize('org-e2e', '5000000');
    expect(h1.allowed).toBe(true);
    expect(h1.source).toBe('remote');
    expect(h2.allowed).toBe(true);
    expect(h2.source).toBe('lease');
    expect(mockFetch).toHaveBeenCalledTimes(1);

    await manager.close();
    expect(mockFetch).toHaveBeenCalledTimes(2);
    const consumeBody = JSON.parse(String(mockFetch.mock.calls[1][1]?.body));
    expect(consumeBody).toEqual({
      reservationId: 'lease-e2e',
      actualCreditsMicro: '15000000',
    });
  });
});
