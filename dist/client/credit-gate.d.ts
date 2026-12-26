import type { ConsumeCreditRequestDTO, ConsumeCreditResponseDTO, ExtendCreditRequestDTO, ExtendCreditResponseDTO, PostUsageDTO, ReleaseCreditRequestDTO, ReleaseCreditResponseDTO, ReserveCreditRequestDTO, ReserveCreditResponseDTO } from '../types/dtos.js';
import type { TokenSvcRequestOptions } from './client.js';
import type { CreditGateTransport } from './credit-transport.js';
export type CreditFailureMode = 'fail-closed' | 'fail-open-capped' | 'fail-open';
export type CircuitState = 'closed' | 'open' | 'half-open';
export type CreditGateUnavailableReason = 'circuit_open' | 'timeout' | 'transport_error' | 'degraded_cap_exceeded';
export declare class CreditGateUnavailableError extends Error {
    readonly reason: CreditGateUnavailableReason;
    readonly orgId: string;
    readonly causeError?: unknown;
    constructor(opts: {
        reason: CreditGateUnavailableReason;
        orgId: string;
        message: string;
        cause?: unknown;
    });
}
export interface DeferredUsageEntry {
    orgId: string;
    event: PostUsageDTO;
    enqueuedAtMs: number;
}
export interface CreditGateReserveOutcome {
    allowed: boolean;
    degraded: boolean;
    source: 'remote' | 'fallback';
    reason: CreditGateUnavailableReason | null;
    verdict: ReserveCreditResponseDTO | null;
}
export interface TokenSvcCreditGateOptions {
    transport: CreditGateTransport;
    /** Outage fallback policy when the transport fails or the circuit is open. Default: `'fail-closed'`. */
    failureMode?: CreditFailureMode;
    /** Fast per-call timeout for gate operations in ms. Default: `300`. */
    gateTimeoutMs?: number;
    /** Consecutive transient failures required to open the circuit breaker. Default: `3`. */
    failureThreshold?: number;
    /** Time in ms the circuit stays open before allowing a half-open probe. Default: `15_000`. */
    cooldownMs?: number;
    /** Rolling window in ms for `'fail-open-capped'` degraded budgets. Default: `300_000` (5 min). */
    degradedWindowMs?: number;
    /** Max micro-credits allowed during degraded mode inside `degradedWindowMs` (for `'fail-open-capped'`). */
    maxDegradedCreditsMicro?: bigint;
    /** Max calls allowed during degraded mode inside `degradedWindowMs` (for `'fail-open-capped'`). */
    maxDegradedCalls?: number;
    /** Max deferred usage entries buffered in memory while degraded. Default: `10_000`. */
    maxDeferredQueueSize?: number;
    /** Optional persistence hook called whenever a usage event is queued during degradation. */
    onPersistFallback?: (entry: DeferredUsageEntry) => void | Promise<void>;
    /** Fired whenever a gate call hits a timeout, transport failure, or open circuit. */
    onDegraded?: (info: {
        orgId: string;
        reason: CreditGateUnavailableReason;
        error?: unknown;
    }) => void;
    /** Fired when the circuit breaker transitions states. */
    onCircuitStateChange?: (from: CircuitState, to: CircuitState) => void;
    /** Fired when fallback allows a request through (`fail-open` / `fail-open-capped`). */
    onFallbackAllow?: (info: {
        orgId: string;
        amountCreditsMicro: string;
        reason: CreditGateUnavailableReason;
    }) => void;
    /** Fired when fallback denies a request (`fail-closed` / degraded cap hit). */
    onFallbackDeny?: (info: {
        orgId: string;
        amountCreditsMicro: string;
        reason: CreditGateUnavailableReason;
    }) => void;
    /** Fired after deferred usage entries successfully flush to the transport. */
    onReconcileFlushed?: (count: number) => void;
    /** Fired when flushing a deferred usage entry fails. */
    onReconcileError?: (err: unknown, entry: DeferredUsageEntry) => void;
    /** Clock override for deterministic testing. */
    now?: () => number;
}
/**
 * Resilient credit gate wrapper with:
 * - Dedicated fast gate timeout (`gateTimeoutMs`)
 * - Sliding circuit breaker (`closed` / `open` / `half-open`)
 * - Policy-driven outage behavior (`fail-closed` | `fail-open-capped` | `fail-open`)
 * - Deferred idempotent usage reconciliation queue flushed automatically on recovery.
 */
export declare class TokenSvcCreditGate {
    readonly transport: CreditGateTransport;
    readonly failureMode: CreditFailureMode;
    readonly gateTimeoutMs: number;
    private readonly failureThreshold;
    private readonly cooldownMs;
    private readonly degradedWindowMs;
    private readonly maxDegradedCreditsMicro?;
    private readonly maxDegradedCalls?;
    private readonly maxDeferredQueueSize;
    private readonly now;
    private readonly onPersistFallback?;
    private readonly onDegraded?;
    private readonly onCircuitStateChange?;
    private readonly onFallbackAllow?;
    private readonly onFallbackDeny?;
    private readonly onReconcileFlushed?;
    private readonly onReconcileError?;
    private state;
    private consecutiveFailures;
    private openedAtMs;
    private halfOpenProbeInFlight;
    private degradedRecords;
    private deferredQueue;
    private flushingPromise;
    constructor(options: TokenSvcCreditGateOptions);
    get circuitState(): CircuitState;
    get deferredQueueSize(): number;
    private transitionState;
    /**
     * Executes a transport call under the circuit breaker + fast timeout SLA.
     */
    executeWithBreaker<T>(orgId: string, fn: (opts: TokenSvcRequestOptions) => Promise<T>, opts?: TokenSvcRequestOptions): Promise<T>;
    recordSuccess(): void;
    recordFailure(): void;
    /**
     * Evaluates whether a degraded fallback call should be allowed under the
     * configured `failureMode` and rolling-window degraded caps.
     */
    evaluateFallback(orgId: string, amountCreditsMicro: string, reason: CreditGateUnavailableReason, error?: unknown): CreditGateReserveOutcome;
    reserve(orgId: string, body: ReserveCreditRequestDTO, opts?: TokenSvcRequestOptions): Promise<CreditGateReserveOutcome>;
    consume(orgId: string, body: ConsumeCreditRequestDTO, opts?: TokenSvcRequestOptions): Promise<ConsumeCreditResponseDTO>;
    release(orgId: string, body: ReleaseCreditRequestDTO, opts?: TokenSvcRequestOptions): Promise<ReleaseCreditResponseDTO>;
    extend(orgId: string, body: ExtendCreditRequestDTO, opts?: TokenSvcRequestOptions): Promise<ExtendCreditResponseDTO>;
    /**
     * Queues a usage event for idempotent reconciliation once the transport recovers.
     */
    enqueueDeferredUsage(orgId: string, event: PostUsageDTO): void;
    /**
     * Flushes all buffered deferred usage events idempotently via `transport.recordUsage`.
     * Stops early on the first transient failure to preserve ordering & avoid thrashing.
     */
    flushDeferredUsage(): Promise<number>;
    private pruneDegradedRecords;
}
