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

  it('handles denied acquire/renew, oversized requests, transport fallback, and TTL-based background renewal', async () => {
    let nowMs = 10_000;
    const transport = makeMockTransport();
    const gate = new TokenSvcCreditGate({
      transport,
      failureMode: 'fail-open',
      failureThreshold: 1,
      cooldownMs: 60_000,
      now: () => nowMs,
    });
    const manager = new TokenSvcCreditLeaseManager({
      gate,
      leaseChunkMicro: 100n,
      leaseTtlMs: 10_000,
      refillThresholdRatio: 0.1,
      refillTtlRatio: 0.5,
      now: () => nowMs,
    });

    // Denied lease acquire -> returns remote denial
    transport.acquireLease.mockResolvedValueOnce(makeLeaseRes({ canProceed: false, reservationId: null }));
    const denied = await manager.authorize('org-deny', '50');
    expect(denied).toMatchObject({ allowed: false, source: 'remote', degraded: false, reservationId: null });
    denied.settle('0');

    // Oversized request (> leaseChunkMicro) acquires desiredChunk=est without expiresAt/leaseTtlMs
    transport.acquireLease.mockResolvedValueOnce({
      ...makeReserveRes({ reservationId: 'lease-big' }),
    } as LeaseCreditResponseDTO);
    const big = await manager.authorize('org-big', '250');
    expect(big.allowed).toBe(true);
    expect(transport.acquireLease.mock.calls[1][1].amountCreditsMicro).toBe('250');
    // Duplicate settle is ignored and settle clamps negative/positive overflow at 0n
    big.settle('0');
    big.settle('999');
    expect(manager.getLeaseSnapshot('org-big')?.spentSinceSyncMicro).toBe(0n);
    manager.settle('org-big', '0', '500');
    expect(manager.getLeaseSnapshot('org-big')?.remainingMicro).toBe(0n);
    // settle on unknown org is a no-op
    manager.settle('org-missing', '10', '5');

    // TTL ratio triggers background renewal; if it fails, renewingPromise is cleared without crashing
    transport.acquireLease.mockResolvedValueOnce(
      makeLeaseRes({
        reservationId: 'lease-ttl',
        expiresAt: new Date(nowMs + 10_000).toISOString(),
        leaseTtlMs: 10_000,
      }),
    );
    await manager.authorize('org-ttl', '10');
    nowMs += 6_000; // 4s left of 10s (40% < 50% refillTtlRatio)
    transport.renewLease.mockRejectedValueOnce(new Error('transient renew failure'));
    const ttlHit = await manager.authorize('org-ttl', '10');
    expect(ttlHit.allowed).toBe(true);
    expect(ttlHit.source).toBe('lease');
    await new Promise((r) => setTimeout(r, 10));

    // Expire the lease and return denied on sync renew
    nowMs += 10_000;
    // Reset circuit after earlier renew failure by using a fresh manager/gate
    const transport2 = makeMockTransport();
    const gate2 = new TokenSvcCreditGate({ transport: transport2, failureMode: 'fail-open', now: () => nowMs });
    const manager2 = new TokenSvcCreditLeaseManager({
      gate: gate2,
      leaseChunkMicro: 100n,
      leaseTtlMs: 10_000,
      now: () => nowMs,
    });
    transport2.acquireLease.mockResolvedValueOnce(
      makeLeaseRes({
        reservationId: 'lease-exp',
        expiresAt: new Date(nowMs + 10_000).toISOString(),
        leaseTtlMs: 10_000,
      }),
    );
    await manager2.authorize('org-exp', '10');
    nowMs += 11_000;
    transport2.renewLease.mockResolvedValueOnce({
      ...makeLeaseRes({ canProceed: false, reservationId: null }),
      settledStatus: 'consumed',
    });
    const expDenied = await manager2.authorize('org-exp', '10');
    expect(expDenied).toMatchObject({ allowed: false, source: 'remote', degraded: false });

    // Transport failure on authorize falls back to gate policy
    transport2.acquireLease.mockRejectedValueOnce(new Error('network down'));
    const fb = await manager2.authorize('org-fb', '10');
    expect(fb).toMatchObject({ allowed: true, source: 'fallback', degraded: true, reason: 'transport_error' });
    fb.settle('5');

    // drain awaits in-flight renewal before consuming
    transport2.acquireLease.mockResolvedValueOnce(
      makeLeaseRes({
        reservationId: 'lease-drain-race',
        expiresAt: new Date(nowMs + 10_000).toISOString(),
        leaseTtlMs: 10_000,
      }),
    );
    let resolveRenew!: (v: RenewCreditLeaseResponseDTO) => void;
    transport2.renewLease.mockImplementationOnce(
      () => new Promise<RenewCreditLeaseResponseDTO>((resolve) => { resolveRenew = resolve; }),
    );
    transport2.consume.mockResolvedValueOnce({ consumed: true, status: 'consumed' });
    await manager2.authorize('org-race', '50');
    // Drop below default 25% watermark to trigger background renewal
    await manager2.authorize('org-race', '30');
    const closePromise = manager2.close();
    resolveRenew({
      ...makeLeaseRes({ reservationId: 'lease-drain-race-2' }),
      settledStatus: 'consumed',
    });
    await closePromise;
    expect(transport2.consume).toHaveBeenCalled();
  });
});

describe('TokenSvcCreditGate edge cases', () => {
  it('supports release/extend/consume through breaker, timeouts, half-open rejection, and caller AbortSignal', async () => {
    let nowMs = 1_000;
    const degraded: string[] = [];
    const denied: string[] = [];
    const allowed: string[] = [];
    const transport = makeMockTransport();
    transport.release.mockResolvedValueOnce({ released: true, status: 'released' });
    transport.extend.mockResolvedValueOnce({ extended: true, status: 'held', expiresAt: null });
    transport.consume.mockResolvedValueOnce({ consumed: true, status: 'consumed' });

    const gate = new TokenSvcCreditGate({
      transport,
      gateTimeoutMs: 25,
      failureMode: 'fail-open-capped',
      maxDegradedCalls: 1,
      failureThreshold: 1,
      cooldownMs: 5_000,
      now: () => nowMs,
      onDegraded: (i) => degraded.push(i.reason),
      onFallbackAllow: (i) => allowed.push(i.reason),
      onFallbackDeny: (i) => denied.push(i.reason),
    });

    await expect(gate.release('org-1', { reservationId: 'r1' })).resolves.toEqual({
      released: true,
      status: 'released',
    });
    await expect(
      gate.extend('org-1', { reservationId: 'r1', ttlMs: 30_000 }),
    ).resolves.toMatchObject({ extended: true, status: 'held' });
    await expect(
      gate.consume('org-1', { reservationId: 'r1', actualCreditsMicro: '5' }),
    ).resolves.toEqual({ consumed: true, status: 'consumed' });

    // Pre-aborted caller signal rejects immediately without tripping circuit
    const preAborted = new AbortController();
    preAborted.abort(new Error('caller cancelled'));
    await expect(
      gate.executeWithBreaker('org-1', async () => 'never', { signal: preAborted.signal }),
    ).rejects.toThrow('caller cancelled');
    expect(gate.circuitState).toBe('closed');

    // Non-Error rejection maps to transport_error
    transport.reserve.mockRejectedValueOnce('string failure');
    const rStr = await gate.reserve('org-1', { amountCreditsMicro: '1', idempotencyKey: 's1' });
    expect(rStr).toMatchObject({ allowed: true, degraded: true, reason: 'transport_error' });
    expect(allowed).toContain('transport_error');

    // Half-open concurrent probe is rejected with circuit_open
    nowMs += 6_000;
    let releaseProbe!: (v: ReserveCreditResponseDTO) => void;
    transport.reserve.mockImplementationOnce(
      () => new Promise<ReserveCreditResponseDTO>((resolve) => { releaseProbe = resolve; }),
    );
    const probe1 = gate.reserve('org-1', { amountCreditsMicro: '1', idempotencyKey: 'p1' });
    const probe2 = await gate.reserve('org-1', { amountCreditsMicro: '1', idempotencyKey: 'p2' });
    expect(probe2).toMatchObject({ allowed: false, degraded: true, reason: 'degraded_cap_exceeded' });
    expect(degraded).toContain('circuit_open');
    expect(denied).toContain('degraded_cap_exceeded');
    releaseProbe(makeReserveRes());
    await probe1;

    // Request timeout triggers gateTimeoutMs abort signal
    let timeoutSignalAborted = false;
    transport.reserve.mockImplementationOnce(async (_orgId, _body, opts) => {
      await new Promise((_resolve, reject) => {
        opts?.signal?.addEventListener('abort', () => {
          timeoutSignalAborted = Boolean(opts.signal?.aborted);
          reject(opts.signal?.reason);
        });
      });
      return makeReserveRes();
    });
    const rTimerAbort = await gate.reserve('org-1', { amountCreditsMicro: '1', idempotencyKey: 't0' });
    expect(timeoutSignalAborted).toBe(true);
    expect(rTimerAbort.degraded).toBe(true);

    // TimeoutError / AbortError instance classifies as reason='timeout'
    const gateTimeoutErr = new TokenSvcCreditGate({
      transport,
      failureMode: 'fail-closed',
      onDegraded: (i) => degraded.push(i.reason),
    });
    const timeoutErr = new Error('Credit gate request timed out');
    timeoutErr.name = 'TimeoutError';
    transport.reserve.mockRejectedValueOnce(timeoutErr);
    const rTimeout = await gateTimeoutErr.reserve('org-1', { amountCreditsMicro: '1', idempotencyKey: 't1' });
    expect(rTimeout.degraded).toBe(true);
    expect(rTimeout.allowed).toBe(false);
    expect(degraded).toContain('timeout');

    // Caller abort mid-flight aborts the inner signal
    const gate2 = new TokenSvcCreditGate({ transport, gateTimeoutMs: 5_000 });
    const midAbort = new AbortController();
    const midPromise = gate2.executeWithBreaker(
      'org-1',
      async (opts) => {
        await new Promise((_resolve, reject) => {
          opts.signal?.addEventListener('abort', () => reject(opts.signal?.reason));
        });
        return 'never';
      },
      { signal: midAbort.signal },
    );
    midAbort.abort(new Error('mid-cancel'));
    await expect(midPromise).rejects.toMatchObject({ name: 'CreditGateUnavailableError', reason: 'transport_error' });
  });

  it('handles deferred queue overflow, persist hook errors, and flush failures/dedup', async () => {
    const reconcileErrors: string[] = [];
    const transport = makeMockTransport();
    const gate = new TokenSvcCreditGate({
      transport,
      maxDeferredQueueSize: 1,
      onPersistFallback: async () => {
        throw new Error('disk full');
      },
      onReconcileError: (err) => {
        reconcileErrors.push(err instanceof Error ? err.message : String(err));
      },
    });

    const event = {
      name: 'llm',
      occurredAt: '2026-12-26T00:00:00.000Z',
      llm: 'openai',
      model: 'gpt-4o',
      inputTokens: '1',
      outputTokens: '1',
    };
    gate.enqueueDeferredUsage('org-1', event);
    gate.enqueueDeferredUsage('org-1', event); // overflows maxDeferredQueueSize=1
    await new Promise((r) => setTimeout(r, 10));
    expect(gate.deferredQueueSize).toBe(1);
    expect(reconcileErrors).toEqual(
      expect.arrayContaining(['disk full', expect.stringContaining('exceeded max size 1')]),
    );

    // Concurrent flush deduplicates and stops early on error preserving entry
    let resolveFlush!: () => void;
    transport.recordUsage!.mockImplementationOnce(
      () => new Promise((_, reject) => {
        resolveFlush = () => reject(new Error('still offline'));
      }),
    );
    const f1 = gate.flushDeferredUsage();
    const f2 = gate.flushDeferredUsage();
    resolveFlush();
    const [c1, c2] = await Promise.all([f1, f2]);
    expect(c1).toBe(0);
    expect(c2).toBe(0);
    expect(gate.deferredQueueSize).toBe(1);
    expect(reconcileErrors).toContain('still offline');

    // No-op when transport has no recordUsage
    const gateNoRecord = new TokenSvcCreditGate({
      transport: {
        reserve: transport.reserve,
        consume: transport.consume,
        release: transport.release,
        extend: transport.extend,
        acquireLease: transport.acquireLease,
        renewLease: transport.renewLease,
      },
    });
    gateNoRecord.enqueueDeferredUsage('org-1', event);
    expect(await gateNoRecord.flushDeferredUsage()).toBe(0);
  });
});
