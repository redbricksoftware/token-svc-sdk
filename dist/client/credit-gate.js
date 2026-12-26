import { randomUUID } from 'node:crypto';
export class CreditGateUnavailableError extends Error {
    reason;
    orgId;
    causeError;
    constructor(opts) {
        super(opts.message);
        this.name = 'CreditGateUnavailableError';
        this.reason = opts.reason;
        this.orgId = opts.orgId;
        this.causeError = opts.cause;
    }
}
function isTimeoutError(err) {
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
    transport;
    failureMode;
    gateTimeoutMs;
    failureThreshold;
    cooldownMs;
    degradedWindowMs;
    maxDegradedCreditsMicro;
    maxDegradedCalls;
    maxDeferredQueueSize;
    now;
    onPersistFallback;
    onDegraded;
    onCircuitStateChange;
    onFallbackAllow;
    onFallbackDeny;
    onReconcileFlushed;
    onReconcileError;
    state = 'closed';
    consecutiveFailures = 0;
    openedAtMs = 0;
    halfOpenProbeInFlight = false;
    degradedRecords = [];
    deferredQueue = [];
    flushingPromise = null;
    constructor(options) {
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
    get circuitState() {
        if (this.state === 'open' && this.now() - this.openedAtMs >= this.cooldownMs) {
            return 'half-open';
        }
        return this.state;
    }
    get deferredQueueSize() {
        return this.deferredQueue.length;
    }
    transitionState(next) {
        if (this.state === next)
            return;
        const prev = this.state;
        this.state = next;
        this.onCircuitStateChange?.(prev, next);
    }
    /**
     * Executes a transport call under the circuit breaker + fast timeout SLA.
     */
    async executeWithBreaker(orgId, fn, opts) {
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
        const timer = setTimeout(() => controller.abort(new DOMException('Credit gate request timed out', 'TimeoutError')), timeoutMs);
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
        }
        catch (err) {
            const reason = isTimeoutError(err) ? 'timeout' : 'transport_error';
            this.recordFailure();
            throw new CreditGateUnavailableError({
                reason,
                orgId,
                message: err instanceof Error ? err.message : 'Credit gate transport failure',
                cause: err,
            });
        }
        finally {
            clearTimeout(timer);
            opts?.signal?.removeEventListener('abort', onCallerAbort);
            if (this.state === 'half-open') {
                this.halfOpenProbeInFlight = false;
            }
        }
    }
    recordSuccess() {
        const wasDegraded = this.state !== 'closed' || this.consecutiveFailures > 0;
        this.consecutiveFailures = 0;
        this.halfOpenProbeInFlight = false;
        this.transitionState('closed');
        if (wasDegraded && this.deferredQueue.length > 0) {
            void this.flushDeferredUsage().catch(() => undefined);
        }
    }
    recordFailure() {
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
    evaluateFallback(orgId, amountCreditsMicro, reason, error) {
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
        const callsExceeded = this.maxDegradedCalls !== undefined && usedCalls + 1 > this.maxDegradedCalls;
        const creditsExceeded = this.maxDegradedCreditsMicro !== undefined && usedCredits + amount > this.maxDegradedCreditsMicro;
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
    async reserve(orgId, body, opts) {
        try {
            const verdict = await this.executeWithBreaker(orgId, (innerOpts) => this.transport.reserve(orgId, body, innerOpts), opts);
            return {
                allowed: verdict.canProceed,
                degraded: false,
                source: 'remote',
                reason: null,
                verdict,
            };
        }
        catch (err) {
            const reason = err instanceof CreditGateUnavailableError ? err.reason : 'transport_error';
            return this.evaluateFallback(orgId, body.amountCreditsMicro, reason, err);
        }
    }
    async consume(orgId, body, opts) {
        return this.executeWithBreaker(orgId, (innerOpts) => this.transport.consume(orgId, body, innerOpts), opts);
    }
    async release(orgId, body, opts) {
        return this.executeWithBreaker(orgId, (innerOpts) => this.transport.release(orgId, body, innerOpts), opts);
    }
    async extend(orgId, body, opts) {
        return this.executeWithBreaker(orgId, (innerOpts) => this.transport.extend(orgId, body, innerOpts), opts);
    }
    /**
     * Queues a usage event for idempotent reconciliation once the transport recovers.
     */
    enqueueDeferredUsage(orgId, event) {
        const entry = {
            orgId,
            event: {
                ...event,
                idempotencyKey: event.idempotencyKey ?? randomUUID(),
            },
            enqueuedAtMs: this.now(),
        };
        if (this.deferredQueue.length >= this.maxDeferredQueueSize) {
            this.onReconcileError?.(new Error(`Deferred usage queue exceeded max size ${this.maxDeferredQueueSize}`), entry);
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
    async flushDeferredUsage() {
        if (this.flushingPromise)
            return this.flushingPromise;
        if (!this.transport.recordUsage || this.deferredQueue.length === 0)
            return 0;
        const recordUsage = this.transport.recordUsage.bind(this.transport);
        this.flushingPromise = (async () => {
            let flushed = 0;
            while (this.deferredQueue.length > 0) {
                const entry = this.deferredQueue[0];
                try {
                    await recordUsage(entry.orgId, entry.event);
                    this.deferredQueue.shift();
                    flushed += 1;
                }
                catch (err) {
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
    pruneDegradedRecords(nowMs) {
        const cutoff = nowMs - this.degradedWindowMs;
        if (this.degradedRecords.length === 0)
            return;
        let firstValid = 0;
        while (firstValid < this.degradedRecords.length && this.degradedRecords[firstValid].atMs < cutoff) {
            firstValid += 1;
        }
        if (firstValid > 0) {
            this.degradedRecords = this.degradedRecords.slice(firstValid);
        }
    }
}
