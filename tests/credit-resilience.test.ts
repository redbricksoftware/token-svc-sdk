import { describe, expect, it, jest } from '@jest/globals';
import {
  BillingModeENUM,
  TokenSvcCreditGate,
  TokenSvcCreditLeaseManager,
  type CreditGateTransport,
  type LeaseCreditResponseDTO,
  type RenewCreditLeaseResponseDTO,
  type ReserveCreditResponseDTO,
} from '../src/index.js';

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

function makeMockTransport(): jest.Mocked<Required<CreditGateTransport>> {
  return {
    reserve: jest.fn<CreditGateTransport['reserve']>(),
    consume: jest.fn<CreditGateTransport['consume']>(),
    release: jest.fn<CreditGateTransport['release']>(),
    extend: jest.fn<CreditGateTransport['extend']>(),
    acquireLease: jest.fn<CreditGateTransport['acquireLease']>(),
    renewLease: jest.fn<CreditGateTransport['renewLease']>(),
    recordUsage: jest.fn<NonNullable<CreditGateTransport['recordUsage']>>(),
  };
}

describe('TokenSvcCreditGate', () => {
  it('fails closed by default when transport fails and trips circuit breaker after threshold', async () => {
    let nowMs = 1_000;
    const transitions: string[] = [];
    const transport = makeMockTransport();
    transport.reserve.mockRejectedValue(new Error('connect ECONNREFUSED'));

    const gate = new TokenSvcCreditGate({
      transport,
      failureThreshold: 2,
      cooldownMs: 10_000,
      now: () => nowMs,
      onCircuitStateChange: (from, to) => transitions.push(`${from}->${to}`),
    });

    const r1 = await gate.reserve('org-1', { amountCreditsMicro: '5000000', idempotencyKey: 'k1' });
    expect(r1.allowed).toBe(false);
    expect(r1.degraded).toBe(true);
    expect(r1.reason).toBe('transport_error');
    expect(gate.circuitState).toBe('closed');

    const r2 = await gate.reserve('org-1', { amountCreditsMicro: '5000000', idempotencyKey: 'k2' });
    expect(r2.allowed).toBe(false);
    expect(gate.circuitState).toBe('open');
    expect(transitions).toEqual(['closed->open']);

    // While open, transport is NOT called at all.
    const r3 = await gate.reserve('org-1', { amountCreditsMicro: '5000000', idempotencyKey: 'k3' });
    expect(r3.allowed).toBe(false);
    expect(r3.reason).toBe('circuit_open');
    expect(transport.reserve).toHaveBeenCalledTimes(2);

    // After cooldown, half-open probe succeeds and closes the circuit.
    nowMs += 10_001;
    expect(gate.circuitState).toBe('half-open');
    transport.reserve.mockResolvedValueOnce(makeReserveRes());
    const r4 = await gate.reserve('org-1', { amountCreditsMicro: '5000000', idempotencyKey: 'k4' });
    expect(r4.allowed).toBe(true);
    expect(r4.degraded).toBe(false);
    expect(gate.circuitState).toBe('closed');
  });

  it('enforces fail-open-capped budget and flips to fail-closed when exceeded, then resets after window', async () => {
    let nowMs = 5_000;
    const transport = makeMockTransport();
    transport.reserve.mockRejectedValue(new Error('503 Service Unavailable'));

    const gate = new TokenSvcCreditGate({
      transport,
      failureMode: 'fail-open-capped',
      maxDegradedCreditsMicro: 10_000_000n,
      maxDegradedCalls: 3,
      degradedWindowMs: 30_000,
      failureThreshold: 1,
      cooldownMs: 60_000,
      now: () => nowMs,
    });

    const a1 = await gate.reserve('org-1', { amountCreditsMicro: '6000000', idempotencyKey: 'c1' });
    expect(a1.allowed).toBe(true);
    expect(a1.degraded).toBe(true);

    const a2 = await gate.reserve('org-1', { amountCreditsMicro: '4000000', idempotencyKey: 'c2' });
    expect(a2.allowed).toBe(true);

    // Next call exceeds maxDegradedCreditsMicro (10M) -> flips to deny.
    const a3 = await gate.reserve('org-1', { amountCreditsMicro: '1', idempotencyKey: 'c3' });
    expect(a3.allowed).toBe(false);
    expect(a3.reason).toBe('degraded_cap_exceeded');

    // After rolling window expires, budget resets.
    nowMs += 31_000;
    const a4 = await gate.reserve('org-1', { amountCreditsMicro: '2000000', idempotencyKey: 'c4' });
    expect(a4.allowed).toBe(true);
  });

  it('allows traffic in fail-open mode and flushes deferred usage idempotently on recovery', async () => {
    let nowMs = 1_000;
    const flushed: number[] = [];
    const transport = makeMockTransport();
    transport.reserve.mockRejectedValueOnce(new Error('down'));
    transport.recordUsage!.mockResolvedValue({
      id: 'u-1',
      costCents: '1',
      costUsd: '0.01',
      balances: { year: '1' },
    });

    const gate = new TokenSvcCreditGate({
      transport,
      failureMode: 'fail-open',
      failureThreshold: 1,
      cooldownMs: 5_000,
      now: () => nowMs,
      onReconcileFlushed: (c) => flushed.push(c),
    });

    const res = await gate.reserve('org-1', { amountCreditsMicro: '1000', idempotencyKey: 'fo-1' });
    expect(res.allowed).toBe(true);
    expect(res.degraded).toBe(true);

    gate.enqueueDeferredUsage('org-1', {
      name: 'llm-call',
      occurredAt: new Date(nowMs).toISOString(),
      llm: 'openai',
      model: 'gpt-4o',
      inputTokens: '100',
      outputTokens: '50',
    });
    expect(gate.deferredQueueSize).toBe(1);

    // Recover transport -> half-open probe succeeds and triggers deferred flush.
    nowMs += 6_000;
    transport.reserve.mockResolvedValueOnce(makeReserveRes());
    const recovered = await gate.reserve('org-1', { amountCreditsMicro: '1000', idempotencyKey: 'fo-2' });
    expect(recovered.allowed).toBe(true);
    expect(recovered.degraded).toBe(false);

    // Allow microtask flush to settle
    await new Promise((r) => setTimeout(r, 10));
    expect(gate.deferredQueueSize).toBe(0);
    expect(transport.recordUsage).toHaveBeenCalledTimes(1);
    const sentEvent = transport.recordUsage!.mock.calls[0][1];
    expect(typeof sentEvent.idempotencyKey).toBe('string');
    expect(flushed).toEqual([1]);
  });
});

describe('TokenSvcCreditLeaseManager', () => {
  it('serves subsequent calls locally with zero network hop and adjusts on settle()', async () => {
    const nowMs = 10_000;
    const transport = makeMockTransport();
    transport.acquireLease.mockResolvedValueOnce(
      makeLeaseRes({
        reservationId: 'lease-1',
        expiresAt: new Date(nowMs + 60_000).toISOString(),
        leaseTtlMs: 60_000,
      }),
    );

    const gate = new TokenSvcCreditGate({ transport, failureMode: 'fail-closed', now: () => nowMs });
    const manager = new TokenSvcCreditLeaseManager({
      gate,
      leaseChunkMicro: 100_000_000n,
      leaseTtlMs: 60_000,
      refillThresholdRatio: 0.25,
      now: () => nowMs,
    });

    const h1 = await manager.authorize('org-1', '10000000');
    expect(h1.allowed).toBe(true);
    expect(h1.source).toBe('remote');
    expect(transport.acquireLease).toHaveBeenCalledTimes(1);

    // Actual usage was less than estimate -> refund 4M locally.
    h1.settle('6000000');
    expect(manager.getLeaseSnapshot('org-1')?.remainingMicro).toBe(94_000_000n);
    expect(manager.getLeaseSnapshot('org-1')?.spentSinceSyncMicro).toBe(6_000_000n);

    // Second call hits local lease with NO transport call!
    const h2 = await manager.authorize('org-1', '20000000');
    expect(h2.allowed).toBe(true);
    expect(h2.source).toBe('lease');
    expect(transport.acquireLease).toHaveBeenCalledTimes(1);
    expect(transport.renewLease).toHaveBeenCalledTimes(0);
    expect(manager.getLeaseSnapshot('org-1')?.remainingMicro).toBe(74_000_000n);
  });

  it('triggers background renewal at balance watermark and survives brief outage with active lease', async () => {
    const nowMs = 10_000;
    const transport = makeMockTransport();
    transport.acquireLease.mockResolvedValueOnce(
      makeLeaseRes({
        reservationId: 'lease-1',
        expiresAt: new Date(nowMs + 60_000).toISOString(),
        leaseTtlMs: 60_000,
      }),
    );
    const renewRes: RenewCreditLeaseResponseDTO = {
      ...makeLeaseRes({
        reservationId: 'lease-2',
        expiresAt: new Date(nowMs + 60_000).toISOString(),
        leaseTtlMs: 60_000,
      }),
      settledStatus: 'consumed',
    };
    transport.renewLease.mockResolvedValueOnce(renewRes);

    const gate = new TokenSvcCreditGate({ transport, failureMode: 'fail-closed', now: () => nowMs });
    const manager = new TokenSvcCreditLeaseManager({
      gate,
      leaseChunkMicro: 100_000_000n,
      leaseTtlMs: 60_000,
      refillThresholdRatio: 0.25,
      now: () => nowMs,
    });

    await manager.authorize('org-1', '50000000');
    // Drop below 25% watermark (remaining 20M < 25M) -> triggers background renewal.
    const h2 = await manager.authorize('org-1', '30000000');
    expect(h2.allowed).toBe(true);
    expect(h2.source).toBe('lease');

    await new Promise((r) => setTimeout(r, 10));
    expect(transport.renewLease).toHaveBeenCalledTimes(1);
    expect(transport.renewLease.mock.calls[0][1]).toBe('lease-1');
    expect(transport.renewLease.mock.calls[0][2].spentCreditsMicro).toBe('80000000');
    expect(manager.getLeaseSnapshot('org-1')?.reservationId).toBe('lease-2');
    expect(manager.getLeaseSnapshot('org-1')?.remainingMicro).toBe(100_000_000n);
  });

  it('drains active leases on shutdown to return unused capacity', async () => {
    const transport = makeMockTransport();
    transport.acquireLease.mockResolvedValueOnce(makeLeaseRes({ reservationId: 'lease-drain' }));
    transport.consume.mockResolvedValueOnce({ consumed: true, status: 'consumed' });

    const gate = new TokenSvcCreditGate({ transport });
    const manager = new TokenSvcCreditLeaseManager({ gate, leaseChunkMicro: 50_000_000n });

    const h = await manager.authorize('org-1', '12000000');
    h.settle('9000000');
    await manager.drain();

    expect(transport.consume).toHaveBeenCalledWith(
      'org-1',
      { reservationId: 'lease-drain', actualCreditsMicro: '9000000' },
      expect.any(Object),
    );
    expect(manager.getLeaseSnapshot('org-1')).toBeNull();
  });
});
