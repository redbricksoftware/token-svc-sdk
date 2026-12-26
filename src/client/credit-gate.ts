import { randomUUID } from 'node:crypto';
import type {
  ConsumeCreditRequestDTO,
  ConsumeCreditResponseDTO,
  ExtendCreditRequestDTO,
  ExtendCreditResponseDTO,
  PostUsageDTO,
  ReleaseCreditRequestDTO,
  ReleaseCreditResponseDTO,
  ReserveCreditRequestDTO,
  ReserveCreditResponseDTO,
} from '../types/dtos.js';
import type { TokenSvcRequestOptions } from './client.js';
import type { CreditGateTransport } from './credit-transport.js';

export type CreditFailureMode = 'fail-closed' | 'fail-open-capped' | 'fail-open';
export type CircuitState = 'closed' | 'open' | 'half-open';
export type CreditGateUnavailableReason =
  | 'circuit_open'
  | 'timeout'
  | 'transport_error'
  | 'degraded_cap_exceeded';

export class CreditGateUnavailableError extends Error {
  readonly reason: CreditGateUnavailableReason;
  readonly orgId: string;
  readonly causeError?: unknown;

  constructor(opts: {
    reason: CreditGateUnavailableReason;
    orgId: string;
    message: string;
    cause?: unknown;
  }) {
    super(opts.message);
    this.name = 'CreditGateUnavailableError';
    this.reason = opts.reason;
    this.orgId = opts.orgId;
    this.causeError = opts.cause;
  }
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
  onDegraded?: (info: { orgId: string; reason: CreditGateUnavailableReason; error?: unknown }) => void;
  /** Fired when the circuit breaker transitions states. */
  onCircuitStateChange?: (from: CircuitState, to: CircuitState) => void;
  /** Fired when fallback allows a request through (`fail-open` / `fail-open-capped`). */
  onFallbackAllow?: (info: { orgId: string; amountCreditsMicro: string; reason: CreditGateUnavailableReason }) => void;
  /** Fired when fallback denies a request (`fail-closed` / degraded cap hit). */
  onFallbackDeny?: (info: { orgId: string; amountCreditsMicro: string; reason: CreditGateUnavailableReason }) => void;
  /** Fired after deferred usage entries successfully flush to the transport. */
  onReconcileFlushed?: (count: number) => void;
  /** Fired when flushing a deferred usage entry fails. */
  onReconcileError?: (err: unknown, entry: DeferredUsageEntry) => void;
  /** Clock override for deterministic testing. */
  now?: () => number;
}

interface DegradedRecord {
  atMs: number;
  creditsMicro: bigint;
}

function isTimeoutError(err: unknown): boolean {
  if (err !== null && typeof err === 'object') {
    const name = 'name' in err && typeof err.name === 'string' ? err.name : '';
    const message = 'message' in err && typeof err.message === 'string' ? err.message : '';
    return name === 'AbortError' || name === 'TimeoutError' || /timed out/i.test(message);
  }
  return false;
}

/**
 * Resilient credit gate wrapper with:
 * - Dedicated fast gate timeout (`gateTimeoutMs`)
 * - Sliding circuit breaker (`closed` / `open` / `half-open`)
 * - Policy-driven outage behavior (`fail-closed` | `fail-open-capped` | `fail-open`)
 * - Deferred idempotent usage reconciliation queue flushed automatically on recovery.
 */
export class TokenSvcCreditGate {
  readonly transport: CreditGateTransport;
  readonly failureMode: CreditFailureMode;
  readonly gateTimeoutMs: number;

  private readonly failureThreshold: number;
  private readonly cooldownMs: number;
  private readonly degradedWindowMs: number;
  private readonly maxDegradedCreditsMicro?: bigint;
  private readonly maxDegradedCalls?: number;
  private readonly maxDeferredQueueSize: number;
  private readonly now: () => number;

  private readonly onPersistFallback?: TokenSvcCreditGateOptions['onPersistFallback'];
  private readonly onDegraded?: TokenSvcCreditGateOptions['onDegraded'];
  private readonly onCircuitStateChange?: TokenSvcCreditGateOptions['onCircuitStateChange'];
  private readonly onFallbackAllow?: TokenSvcCreditGateOptions['onFallbackAllow'];
  private readonly onFallbackDeny?: TokenSvcCreditGateOptions['onFallbackDeny'];
  private readonly onReconcileFlushed?: TokenSvcCreditGateOptions['onReconcileFlushed'];
  private readonly onReconcileError?: TokenSvcCreditGateOptions['onReconcileError'];

  private state: CircuitState = 'closed';
  private consecutiveFailures = 0;
  private openedAtMs = 0;
  private halfOpenProbeInFlight = false;

  private degradedRecords: DegradedRecord[] = [];
  private deferredQueue: DeferredUsageEntry[] = [];
  private flushingPromise: Promise<number> | null = null;

  constructor(options: TokenSvcCreditGateOptions) {
    this.transport = options.transport;
    this.failureMode = options.failureMode ?? 'fail-closed';
    this.gateTimeoutMs = Math.max(1, options.gateTimeoutMs ?? 300);
    this.failureThreshold = Math.max(1, options.failureThreshold ?? 3);
    this.cooldownMs = Math.max(1, options.cooldownMs ?? 15_000);
    this.degradedWindowMs = Math.max(1, options.degradedWindowMs ?? 300_000);
    this.maxDegradedCreditsMicro = options.maxDegradedCreditsMicro;
    this.maxDegradedCalls = options.maxDegradedCalls;
    this.maxDeferredQueueSize = Math.max(1, options.maxDeferredQueueSize ?? 10_000);
    this.now = options.now ?? (() => Date.now());

    this.onPersistFallback = options.onPersistFallback;
    this.onDegraded = options.onDegraded;
    this.onCircuitStateChange = options.onCircuitStateChange;
    this.onFallbackAllow = options.onFallbackAllow;
    this.onFallbackDeny = options.onFallbackDeny;
    this.onReconcileFlushed = options.onReconcileFlushed;
    this.onReconcileError = options.onReconcileError;
  }

  get circuitState(): CircuitState {
    if (this.state === 'open' && this.now() - this.openedAtMs >= this.cooldownMs) {
      return 'half-open';
    }
    return this.state;
  }

  get deferredQueueSize(): number {
    return this.deferredQueue.length;
  }

  private transitionState(next: CircuitState): void {
    if (this.state === next) return;
    const prev = this.state;
    this.state = next;
    this.onCircuitStateChange?.(prev, next);
  }

  /**
   * Executes a transport call under the circuit breaker + fast timeout SLA.
   */
  async executeWithBreaker<T>(
    orgId: string,
    fn: (opts: TokenSvcRequestOptions) => Promise<T>,
    opts?: TokenSvcRequestOptions,
  ): Promise<T> {
    const current = this.circuitState;
    if (current === 'open') {
      throw new CreditGateUnavailableError({
        reason: 'circuit_open',
        orgId,
        message: `Credit gate circuit is open for org ${orgId}`,
      });
    }
    if (current === 'half-open') {
      if (this.halfOpenProbeInFlight) {
        throw new CreditGateUnavailableError({
          reason: 'circuit_open',
          orgId,
          message: `Credit gate circuit is half-open (probe in flight) for org ${orgId}`,
        });
      }
      this.transitionState('half-open');
      this.halfOpenProbeInFlight = true;
    }

    const timeoutMs = opts?.timeoutMs ?? this.gateTimeoutMs;
    const controller = new AbortController();
    const timer = setTimeout(
      () => controller.abort(new DOMException('Credit gate request timed out', 'TimeoutError')),
      timeoutMs,
    );
    const onCallerAbort = () => controller.abort(opts?.signal?.reason);
    if (opts?.signal) {
      if (opts.signal.aborted) {
        clearTimeout(timer);
        this.halfOpenProbeInFlight = false;
        throw opts.signal.reason ?? new DOMException('Aborted', 'AbortError');
      }
      opts.signal.addEventListener('abort', onCallerAbort, { once: true });
    }

    try {
      const result = await fn({ ...opts, timeoutMs, signal: controller.signal });
      this.recordSuccess();
      return result;
    } catch (err) {
      const reason: CreditGateUnavailableReason = isTimeoutError(err) ? 'timeout' : 'transport_error';
      this.recordFailure();
      throw new CreditGateUnavailableError({
        reason,
        orgId,
        message: err instanceof Error ? err.message : 'Credit gate transport failure',
        cause: err,
      });
    } finally {
      clearTimeout(timer);
      opts?.signal?.removeEventListener('abort', onCallerAbort);
      if (this.state === 'half-open') {
        this.halfOpenProbeInFlight = false;
      }
    }
  }

  recordSuccess(): void {
    const wasDegraded = this.state !== 'closed' || this.consecutiveFailures > 0;
    this.consecutiveFailures = 0;
    this.halfOpenProbeInFlight = false;
    this.transitionState('closed');
    if (wasDegraded && this.deferredQueue.length > 0) {
      void this.flushDeferredUsage().catch(() => undefined);
    }
  }

  recordFailure(): void {
    this.halfOpenProbeInFlight = false;
    this.consecutiveFailures += 1;
    if (this.state === 'half-open' || this.consecutiveFailures >= this.failureThreshold) {
      this.openedAtMs = this.now();
      this.transitionState('open');
    }
  }

  /**
   * Evaluates whether a degraded fallback call should be allowed under the
   * configured `failureMode` and rolling-window degraded caps.
   */
  evaluateFallback(
    orgId: string,
    amountCreditsMicro: string,
    reason: CreditGateUnavailableReason,
    error?: unknown,
  ): CreditGateReserveOutcome {
    this.onDegraded?.({ orgId, reason, error });

    if (this.failureMode === 'fail-closed') {
      this.onFallbackDeny?.({ orgId, amountCreditsMicro, reason });
      return {
        allowed: false,
        degraded: true,
        source: 'fallback',
        reason,
        verdict: null,
      };
    }

    if (this.failureMode === 'fail-open') {
      this.onFallbackAllow?.({ orgId, amountCreditsMicro, reason });
      return {
        allowed: true,
        degraded: true,
        source: 'fallback',
        reason,
        verdict: null,
      };
    }

    // fail-open-capped
    const nowMs = this.now();
    this.pruneDegradedRecords(nowMs);
    const amount = BigInt(amountCreditsMicro);
    const usedCalls = this.degradedRecords.length;
    const usedCredits = this.degradedRecords.reduce((acc, r) => acc + r.creditsMicro, 0n);

    const callsExceeded =
      this.maxDegradedCalls !== undefined && usedCalls + 1 > this.maxDegradedCalls;
    const creditsExceeded =
      this.maxDegradedCreditsMicro !== undefined && usedCredits + amount > this.maxDegradedCreditsMicro;

    if (callsExceeded || creditsExceeded) {
      this.onFallbackDeny?.({
        orgId,
        amountCreditsMicro,
        reason: 'degraded_cap_exceeded',
      });
      return {
        allowed: false,
        degraded: true,
        source: 'fallback',
        reason: 'degraded_cap_exceeded',
        verdict: null,
      };
    }

    this.degradedRecords.push({ atMs: nowMs, creditsMicro: amount });
    this.onFallbackAllow?.({ orgId, amountCreditsMicro, reason });
    return {
      allowed: true,
      degraded: true,
      source: 'fallback',
      reason,
      verdict: null,
    };
  }

  async reserve(
    orgId: string,
    body: ReserveCreditRequestDTO,
    opts?: TokenSvcRequestOptions,
  ): Promise<CreditGateReserveOutcome> {
    try {
      const verdict = await this.executeWithBreaker(
        orgId,
        (innerOpts) => this.transport.reserve(orgId, body, innerOpts),
        opts,
      );
      return {
        allowed: verdict.canProceed,
        degraded: false,
        source: 'remote',
        reason: null,
        verdict,
      };
    } catch (err) {
      const reason: CreditGateUnavailableReason =
        err instanceof CreditGateUnavailableError ? err.reason : 'transport_error';
      return this.evaluateFallback(orgId, body.amountCreditsMicro, reason, err);
    }
  }

  async consume(
    orgId: string,
    body: ConsumeCreditRequestDTO,
    opts?: TokenSvcRequestOptions,
  ): Promise<ConsumeCreditResponseDTO> {
    return this.executeWithBreaker(orgId, (innerOpts) => this.transport.consume(orgId, body, innerOpts), opts);
  }

  async release(
    orgId: string,
    body: ReleaseCreditRequestDTO,
    opts?: TokenSvcRequestOptions,
  ): Promise<ReleaseCreditResponseDTO> {
    return this.executeWithBreaker(orgId, (innerOpts) => this.transport.release(orgId, body, innerOpts), opts);
  }

  async extend(
    orgId: string,
    body: ExtendCreditRequestDTO,
    opts?: TokenSvcRequestOptions,
  ): Promise<ExtendCreditResponseDTO> {
    return this.executeWithBreaker(orgId, (innerOpts) => this.transport.extend(orgId, body, innerOpts), opts);
  }

  /**
   * Queues a usage event for idempotent reconciliation once the transport recovers.
   */
  enqueueDeferredUsage(orgId: string, event: PostUsageDTO): void {
    const entry: DeferredUsageEntry = {
      orgId,
      event: {
        ...event,
        idempotencyKey: event.idempotencyKey ?? randomUUID(),
      },
      enqueuedAtMs: this.now(),
    };
    if (this.deferredQueue.length >= this.maxDeferredQueueSize) {
      this.onReconcileError?.(
        new Error(`Deferred usage queue exceeded max size ${this.maxDeferredQueueSize}`),
        entry,
      );
      return;
    }
    this.deferredQueue.push(entry);
    if (this.onPersistFallback) {
      void Promise.resolve(this.onPersistFallback(entry)).catch((err) => {
        this.onReconcileError?.(err, entry);
      });
    }
  }

  /**
   * Flushes all buffered deferred usage events idempotently via `transport.recordUsage`.
   * Stops early on the first transient failure to preserve ordering & avoid thrashing.
   */
  async flushDeferredUsage(): Promise<number> {
    if (this.flushingPromise) return this.flushingPromise;
    if (!this.transport.recordUsage || this.deferredQueue.length === 0) return 0;

    const recordUsage = this.transport.recordUsage.bind(this.transport);
    this.flushingPromise = (async () => {
      let flushed = 0;
      while (this.deferredQueue.length > 0) {
        const entry = this.deferredQueue[0];
        try {
          await recordUsage(entry.orgId, entry.event);
          this.deferredQueue.shift();
          flushed += 1;
        } catch (err) {
          this.onReconcileError?.(err, entry);
          break;
        }
      }
      if (flushed > 0) {
        this.onReconcileFlushed?.(flushed);
      }
      return flushed;
    })().finally(() => {
      this.flushingPromise = null;
    });

    return this.flushingPromise;
  }

  private pruneDegradedRecords(nowMs: number): void {
    const cutoff = nowMs - this.degradedWindowMs;
    if (this.degradedRecords.length === 0) return;
    let firstValid = 0;
    while (firstValid < this.degradedRecords.length && this.degradedRecords[firstValid].atMs < cutoff) {
      firstValid += 1;
    }
    if (firstValid > 0) {
      this.degradedRecords = this.degradedRecords.slice(firstValid);
    }
  }
}
