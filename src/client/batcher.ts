import { randomUUID } from 'node:crypto';
import type {
  BatchMeterEventResponseDTO,
  PostAdminMeterEventDTO,
  PostMeterEventDTO,
} from '../types/dtos.js';
import { NON_RETRYABLE_429_CODES, type TokenSvcClient } from './client.js';
import { TokenSvcApiError } from './errors.js';

export type MeterBatcherMode = 'org' | 'admin';

export interface TokenSvcMeterBatcherOptions<TEvent extends PostMeterEventDTO = PostMeterEventDTO> {
  client: TokenSvcClient;
  /** Target endpoint mode: `'org'` calls `client.meters.recordBatch`, `'admin'` calls `recordAdminBatch`. */
  mode?: MeterBatcherMode;
  /** Max events per flush request (clamped 1..100, default 50). */
  maxBatchSize?: number;
  /** Max buffered events before dropping new events via `onError` (default 10_000). */
  maxQueueSize?: number;
  /** Periodic flush interval in ms (0 disables background timer, default 2000). */
  flushIntervalMs?: number;
  /** Max retry attempts for transient 429/5xx/network errors (default 3). */
  maxRetries?: number;
  /** Base exponential backoff delay in ms (default 200). */
  retryBaseDelayMs?: number;
  /** Called if a batch fails permanently after retries or queue overflows. */
  onError?: (err: unknown, batch: TEvent[]) => void;
  /** Called after each successful batch flush. */
  onFlush?: (result: BatchMeterEventResponseDTO, batchSize: number) => void;
}

const MAX_BACKOFF_MS = 10_000;
const DEFAULT_MAX_QUEUE_SIZE = 10_000;

function isRetryableBatchError(err: unknown): boolean {
  if (err instanceof TokenSvcApiError) {
    if (err.status === 429 && NON_RETRYABLE_429_CODES.has(err.code)) {
      return false;
    }
    return err.status === 429 || err.status >= 500;
  }
  return err instanceof TypeError;
}

function sleepMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * High-throughput, idempotency-safe meter event batcher with background flush
 * interval, size-based chunking (up to 100 events/request), and exponential
 * backoff retries for transient 429/5xx/network failures.
 */
export class TokenSvcMeterBatcher<TEvent extends PostMeterEventDTO = PostMeterEventDTO> {
  private readonly client: TokenSvcClient;
  private readonly mode: MeterBatcherMode;
  private readonly maxBatchSize: number;
  private readonly maxQueueSize: number;
  private readonly flushIntervalMs: number;
  private readonly maxRetries: number;
  private readonly retryBaseDelayMs: number;
  private readonly onError?: (err: unknown, batch: TEvent[]) => void;
  private readonly onFlush?: (result: BatchMeterEventResponseDTO, batchSize: number) => void;

  private buffer: TEvent[] = [];
  private timer: ReturnType<typeof setInterval> | null = null;
  private activeFlush: Promise<void> | null = null;

  constructor(options: TokenSvcMeterBatcherOptions<TEvent>) {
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

  get pendingCount(): number {
    return this.buffer.length;
  }

  enqueue(event: TEvent): void {
    const copy: TEvent = {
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
    } else {
      this.ensureTimer();
    }
  }

  private ensureTimer(): void {
    if (this.timer !== null || this.flushIntervalMs <= 0) return;
    this.timer = setInterval(() => {
      if (this.buffer.length > 0) {
        void this.flush().catch(() => undefined);
      }
    }, this.flushIntervalMs);
    if (typeof this.timer.unref === 'function') {
      this.timer.unref();
    }
  }

  private stopTimer(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  async flush(): Promise<void> {
    while (this.activeFlush) {
      await this.activeFlush;
    }
    if (this.buffer.length === 0) return;

    const run = (async () => {
      while (this.buffer.length > 0) {
        const batch = this.buffer.splice(0, this.maxBatchSize);
        await this.sendWithRetry(batch);
      }
    })();

    this.activeFlush = run;
    try {
      await run;
    } finally {
      this.activeFlush = null;
    }
  }

  private async sendWithRetry(batch: TEvent[]): Promise<void> {
    const maxAttempts = this.maxRetries + 1;
    let lastError: unknown;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const result =
          this.mode === 'admin'
            ? await this.client.meters.recordAdminBatch({ events: batch as unknown as PostAdminMeterEventDTO[] })
            : await this.client.meters.recordBatch({ events: batch });
        this.onFlush?.(result, batch.length);
        return;
      } catch (err) {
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

  async close(): Promise<void> {
    this.stopTimer();
    await this.flush();
  }
}
