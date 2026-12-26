import { randomUUID } from 'node:crypto';
import type { LeaseCreditResponseDTO, RenewCreditLeaseResponseDTO } from '../types/dtos.js';
import {
  CreditGateUnavailableError,
  type CreditGateUnavailableReason,
  type TokenSvcCreditGate,
} from './credit-gate.js';

export interface CreditLeaseHandle {
  allowed: boolean;
  source: 'lease' | 'remote' | 'fallback';
  degraded: boolean;
  reason: CreditGateUnavailableReason | null;
  reservationId: string | null;
  /**
   * Adjusts the local lease accounting once actual spend is known.
   * Safe to call multiple times (only the first call applies).
   */
  settle(actualCreditsMicro: string): void;
}

export interface TokenSvcCreditLeaseManagerOptions {
  gate: TokenSvcCreditGate;
  /** Credits requested per lease chunk (default: `100_000_000n` = 100 credits). */
  leaseChunkMicro?: bigint;
  /** Lease TTL in ms (default: `60_000`). */
  leaseTtlMs?: number;
  /** Trigger background async renewal when remaining balance ratio drops below this (default: `0.25`). */
  refillThresholdRatio?: number;
  /** Trigger background async renewal when remaining TTL ratio drops below this (default: `0.30`). */
  refillTtlRatio?: number;
  /** Caller instance identifier attached to lease requests. */
  instanceId?: string;
  /** Clock override for deterministic testing. */
  now?: () => number;
}

interface OrgLeaseState {
  reservationId: string;
  chunkMicro: bigint;
  remainingMicro: bigint;
  spentSinceSyncMicro: bigint;
  expiresAtMs: number;
  leaseTtlMs: number;
  renewingPromise: Promise<void> | null;
}

/**
 * In-memory credit lease manager eliminating per-call network hops for high-QPS
 * AI workloads while buffering brief service/DB outages with pre-authorized holds.
 *
 * - Normal hit path: `0ms` in-memory deduction against an active lease.
 * - Background refill: asynchronously settles spent credits & renews in one RTT
 *   at the configured balance or TTL watermark.
 * - Outage fallback: delegates cleanly to {@link TokenSvcCreditGate}'s
 *   `fail-closed` / `fail-open-capped` / `fail-open` policy once a lease runs dry.
 * - Shutdown: `drain()` settles every active lease so unused capacity returns immediately.
 */
export class TokenSvcCreditLeaseManager {
  private readonly gate: TokenSvcCreditGate;
  private readonly leaseChunkMicro: bigint;
  private readonly leaseTtlMs: number;
  private readonly refillThresholdRatio: number;
  private readonly refillTtlRatio: number;
  private readonly instanceId: string;
  private readonly now: () => number;

  private readonly leases = new Map<string, OrgLeaseState>();

  constructor(options: TokenSvcCreditLeaseManagerOptions) {
    this.gate = options.gate;
    this.leaseChunkMicro = options.leaseChunkMicro ?? 100_000_000n;
    this.leaseTtlMs = Math.max(1_000, options.leaseTtlMs ?? 60_000);
    this.refillThresholdRatio = Math.min(0.95, Math.max(0.01, options.refillThresholdRatio ?? 0.25));
    this.refillTtlRatio = Math.min(0.95, Math.max(0.01, options.refillTtlRatio ?? 0.3));
    this.instanceId = options.instanceId ?? `sdk-${randomUUID()}`;
    this.now = options.now ?? (() => Date.now());
  }

  getLeaseSnapshot(orgId: string): {
    reservationId: string;
    remainingMicro: bigint;
    spentSinceSyncMicro: bigint;
    expiresAtMs: number;
  } | null {
    const state = this.leases.get(orgId);
    if (!state) return null;
    return {
      reservationId: state.reservationId,
      remainingMicro: state.remainingMicro,
      spentSinceSyncMicro: state.spentSinceSyncMicro,
      expiresAtMs: state.expiresAtMs,
    };
  }

  async authorize(orgId: string, estimatedCreditsMicro: string): Promise<CreditLeaseHandle> {
    const est = BigInt(estimatedCreditsMicro);
    const nowMs = this.now();
    const existing = this.leases.get(orgId);

    // 1. Fast 0ms local lease hit path (no network hop!).
    if (existing && existing.expiresAtMs > nowMs && existing.remainingMicro >= est) {
      existing.remainingMicro -= est;
      existing.spentSinceSyncMicro += est;

      if (this.shouldRenew(existing, nowMs)) {
        this.triggerBackgroundRenew(orgId, existing);
      }
      return this.makeLeaseHandle(orgId, existing.reservationId, est, 'lease', false, null);
    }

    // 2. Acquire or synchronously renew a lease chunk.
    const desiredChunk = est > this.leaseChunkMicro ? est : this.leaseChunkMicro;
    try {
      if (existing) {
        await this.syncRenewOrAcquire(orgId, existing, desiredChunk);
      } else {
        await this.acquireFreshLease(orgId, desiredChunk);
      }
    } catch (err) {
      const reason: CreditGateUnavailableReason =
        err instanceof CreditGateUnavailableError ? err.reason : 'transport_error';
      const fallback = this.gate.evaluateFallback(orgId, estimatedCreditsMicro, reason, err);
      return {
        allowed: fallback.allowed,
        source: 'fallback',
        degraded: true,
        reason: fallback.reason,
        reservationId: null,
        settle: () => undefined,
      };
    }

    const updated = this.leases.get(orgId);
    if (!updated || updated.remainingMicro < est) {
      return {
        allowed: false,
        source: 'remote',
        degraded: false,
        reason: null,
        reservationId: updated?.reservationId ?? null,
        settle: () => undefined,
      };
    }

    updated.remainingMicro -= est;
    updated.spentSinceSyncMicro += est;
    return this.makeLeaseHandle(orgId, updated.reservationId, est, 'remote', false, null);
  }

  /**
   * Adjusts an org's active lease balance after actual spend differs from estimate.
   */
  settle(orgId: string, estimatedCreditsMicro: string, actualCreditsMicro: string): void {
    const state = this.leases.get(orgId);
    if (!state) return;
    const est = BigInt(estimatedCreditsMicro);
    const actual = BigInt(actualCreditsMicro);
    const delta = actual - est; // positive = spent more than est; negative = refund
    state.spentSinceSyncMicro = state.spentSinceSyncMicro + delta;
    if (state.spentSinceSyncMicro < 0n) state.spentSinceSyncMicro = 0n;
    state.remainingMicro = state.remainingMicro - delta;
    if (state.remainingMicro < 0n) state.remainingMicro = 0n;
  }

  /**
   * Flushes spent credits for every active lease and releases unused hold capacity.
   */
  async drain(): Promise<void> {
    const entries = [...this.leases.entries()];
    this.leases.clear();
    await Promise.allSettled(
      entries.map(async ([orgId, state]) => {
        if (state.renewingPromise) {
          await state.renewingPromise.catch(() => undefined);
        }
        await this.gate.consume(orgId, {
          reservationId: state.reservationId,
          actualCreditsMicro: state.spentSinceSyncMicro.toString(),
        });
      }),
    );
  }

  async close(): Promise<void> {
    await this.drain();
  }

  private shouldRenew(state: OrgLeaseState, nowMs: number): boolean {
    if (state.renewingPromise) return false;
    const balanceRatio =
      state.chunkMicro > 0n ? Number(state.remainingMicro) / Number(state.chunkMicro) : 0;
    const ttlRemainingMs = state.expiresAtMs - nowMs;
    const ttlRatio = state.leaseTtlMs > 0 ? ttlRemainingMs / state.leaseTtlMs : 0;
    return balanceRatio < this.refillThresholdRatio || ttlRatio < this.refillTtlRatio;
  }

  private triggerBackgroundRenew(orgId: string, state: OrgLeaseState): void {
    const promise = this.syncRenewOrAcquire(orgId, state, this.leaseChunkMicro)
      .catch(() => undefined)
      .finally(() => {
        if (this.leases.get(orgId) === state) {
          state.renewingPromise = null;
        }
      });
    state.renewingPromise = promise;
  }

  private async acquireFreshLease(orgId: string, chunkMicro: bigint): Promise<void> {
    const res: LeaseCreditResponseDTO = await this.gate.executeWithBreaker(orgId, (opts) =>
      this.gate.transport.acquireLease(
        orgId,
        {
          amountCreditsMicro: chunkMicro.toString(),
          ttlMs: this.leaseTtlMs,
          instanceId: this.instanceId,
          idempotencyKey: randomUUID(),
        },
        opts,
      ),
    );

    if (!res.canProceed || !res.reservationId) {
      this.leases.delete(orgId);
      return;
    }

    const ttlMs = res.leaseTtlMs ?? this.leaseTtlMs;
    const expiresAtMs = res.expiresAt ? Date.parse(res.expiresAt) : this.now() + ttlMs;
    this.leases.set(orgId, {
      reservationId: res.reservationId,
      chunkMicro,
      remainingMicro: chunkMicro,
      spentSinceSyncMicro: 0n,
      expiresAtMs,
      leaseTtlMs: ttlMs,
      renewingPromise: null,
    });
  }

  private async syncRenewOrAcquire(
    orgId: string,
    existing: OrgLeaseState,
    nextChunkMicro: bigint,
  ): Promise<void> {
    const spentSnapshot = existing.spentSinceSyncMicro;
    const res: RenewCreditLeaseResponseDTO = await this.gate.executeWithBreaker(orgId, (opts) =>
      this.gate.transport.renewLease(
        orgId,
        existing.reservationId,
        {
          spentCreditsMicro: spentSnapshot.toString(),
          nextAmountCreditsMicro: nextChunkMicro.toString(),
          ttlMs: this.leaseTtlMs,
        },
        opts,
      ),
    );

    if (!res.canProceed || !res.reservationId) {
      this.leases.delete(orgId);
      return;
    }

    const ttlMs = res.leaseTtlMs ?? this.leaseTtlMs;
    const expiresAtMs = res.expiresAt ? Date.parse(res.expiresAt) : this.now() + ttlMs;
    const spentAfterSync =
      existing.spentSinceSyncMicro >= spentSnapshot
        ? existing.spentSinceSyncMicro - spentSnapshot
        : 0n;
    const remainingMicro =
      nextChunkMicro > spentAfterSync ? nextChunkMicro - spentAfterSync : 0n;

    this.leases.set(orgId, {
      reservationId: res.reservationId,
      chunkMicro: nextChunkMicro,
      remainingMicro,
      spentSinceSyncMicro: spentAfterSync,
      expiresAtMs,
      leaseTtlMs: ttlMs,
      renewingPromise: null,
    });
  }

  private makeLeaseHandle(
    orgId: string,
    reservationId: string,
    estimatedMicro: bigint,
    source: 'lease' | 'remote',
    degraded: boolean,
    reason: CreditGateUnavailableReason | null,
  ): CreditLeaseHandle {
    let settled = false;
    return {
      allowed: true,
      source,
      degraded,
      reason,
      reservationId,
      settle: (actualCreditsMicro: string) => {
        if (settled) return;
        settled = true;
        this.settle(orgId, estimatedMicro.toString(), actualCreditsMicro);
      },
    };
  }
}
