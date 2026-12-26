import { type CreditGateUnavailableReason, type TokenSvcCreditGate } from './credit-gate.js';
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
export declare class TokenSvcCreditLeaseManager {
    private readonly gate;
    private readonly leaseChunkMicro;
    private readonly leaseTtlMs;
    private readonly refillThresholdRatio;
    private readonly refillTtlRatio;
    private readonly instanceId;
    private readonly now;
    private readonly leases;
    constructor(options: TokenSvcCreditLeaseManagerOptions);
    getLeaseSnapshot(orgId: string): {
        reservationId: string;
        remainingMicro: bigint;
        spentSinceSyncMicro: bigint;
        expiresAtMs: number;
    } | null;
    authorize(orgId: string, estimatedCreditsMicro: string): Promise<CreditLeaseHandle>;
    /**
     * Adjusts an org's active lease balance after actual spend differs from estimate.
     */
    settle(orgId: string, estimatedCreditsMicro: string, actualCreditsMicro: string): void;
    /**
     * Flushes spent credits for every active lease and releases unused hold capacity.
     */
    drain(): Promise<void>;
    close(): Promise<void>;
    private shouldRenew;
    private triggerBackgroundRenew;
    private acquireFreshLease;
    private syncRenewOrAcquire;
    private makeLeaseHandle;
}
