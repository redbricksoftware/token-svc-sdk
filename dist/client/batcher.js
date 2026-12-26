import { randomUUID } from 'node:crypto';
import { NON_RETRYABLE_429_CODES } from './client.js';
import { TokenSvcApiError } from './errors.js';
const MAX_BACKOFF_MS = 10_000;
const DEFAULT_MAX_QUEUE_SIZE = 10_000;
function isRetryableBatchError(err) {
    if (err instanceof TokenSvcApiError) {
        if (err.status === 429 && NON_RETRYABLE_429_CODES.has(err.code)) {
            return false;
        }
        return err.status === 429 || err.status >= 500;
    }
    return err instanceof TypeError;
}
function sleepMs(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
/**
 * High-throughput, idempotency-safe meter event batcher with background flush
 * interval, size-based chunking (up to 100 events/request), and exponential
 * backoff retries for transient 429/5xx/network failures.
 */
export class TokenSvcMeterBatcher {
    client;
    mode;
    maxBatchSize;
    maxQueueSize;
    flushIntervalMs;
    maxRetries;
    retryBaseDelayMs;
    onError;
    onFlush;
    buffer = [];
    timer = null;
    activeFlush = null;
    constructor(options) {
        this.client = options.client;
        this.mode = options.mode ?? 'org';
        this.maxBatchSize = Math.min(100, Math.max(1, options.maxBatchSize ?? 50));
        this.maxQueueSize = Math.max(this.maxBatchSize, options.maxQueueSize ?? DEFAULT_MAX_QUEUE_SIZE);
        this.flushIntervalMs = Math.max(0, options.flushIntervalMs ?? 2000);
        this.maxRetries = Math.max(0, options.maxRetries ?? 3);
        this.retryBaseDelayMs = Math.max(1, options.retryBaseDelayMs ?? 200);
        this.onError = options.onError;
        this.onFlush = options.onFlush;
    }
    get pendingCount() {
        return this.buffer.length;
    }
    enqueue(event) {
        const copy = {
            ...event,
            idempotencyKey: event.idempotencyKey ?? randomUUID(),
        };
        if (this.buffer.length >= this.maxQueueSize) {
            this.onError?.(new Error(`meter batcher queue exceeded maximum size of ${this.maxQueueSize}`), [copy]);
            return;
        }
        this.buffer.push(copy);
        if (this.buffer.length >= this.maxBatchSize) {
            void this.flush().catch(() => undefined);
        }
        else {
            this.ensureTimer();
        }
    }
    ensureTimer() {
        if (this.timer !== null || this.flushIntervalMs <= 0)
            return;
        this.timer = setInterval(() => {
            if (this.buffer.length > 0) {
                void this.flush().catch(() => undefined);
            }
        }, this.flushIntervalMs);
        if (typeof this.timer.unref === 'function') {
            this.timer.unref();
        }
    }
    stopTimer() {
        if (this.timer !== null) {
            clearInterval(this.timer);
            this.timer = null;
        }
    }
    async flush() {
        while (this.activeFlush) {
            await this.activeFlush;
        }
        if (this.buffer.length === 0)
            return;
        const run = (async () => {
            while (this.buffer.length > 0) {
                const batch = this.buffer.splice(0, this.maxBatchSize);
                await this.sendWithRetry(batch);
            }
        })();
        this.activeFlush = run;
        try {
            await run;
        }
        finally {
            this.activeFlush = null;
        }
    }
    async sendWithRetry(batch) {
        const maxAttempts = this.maxRetries + 1;
        let lastError;
        for (let attempt = 0; attempt < maxAttempts; attempt++) {
            try {
                const result = this.mode === 'admin'
                    ? await this.client.meters.recordAdminBatch({ events: batch })
                    : await this.client.meters.recordBatch({ events: batch });
                this.onFlush?.(result, batch.length);
                return;
            }
            catch (err) {
                lastError = err;
                const isLast = attempt >= maxAttempts - 1;
                if (isLast || !isRetryableBatchError(err)) {
                    this.onError?.(err, batch);
                    return;
                }
                const delay = Math.min(this.retryBaseDelayMs * 2 ** attempt * (0.5 + Math.random() * 0.5), MAX_BACKOFF_MS);
                await sleepMs(delay);
            }
        }
        if (lastError !== undefined) {
            this.onError?.(lastError, batch);
        }
    }
    async close() {
        this.stopTimer();
        await this.flush();
    }
}
