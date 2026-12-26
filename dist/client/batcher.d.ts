import type { BatchMeterEventResponseDTO, PostMeterEventDTO } from '../types/dtos.js';
import { type TokenSvcClient } from './client.js';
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
/**
 * High-throughput, idempotency-safe meter event batcher with background flush
 * interval, size-based chunking (up to 100 events/request), and exponential
 * backoff retries for transient 429/5xx/network failures.
 */
export declare class TokenSvcMeterBatcher<TEvent extends PostMeterEventDTO = PostMeterEventDTO> {
    private readonly client;
    private readonly mode;
    private readonly maxBatchSize;
    private readonly maxQueueSize;
    private readonly flushIntervalMs;
    private readonly maxRetries;
    private readonly retryBaseDelayMs;
    private readonly onError?;
    private readonly onFlush?;
    private buffer;
    private timer;
    private activeFlush;
    constructor(options: TokenSvcMeterBatcherOptions<TEvent>);
    get pendingCount(): number;
    enqueue(event: TEvent): void;
    private ensureTimer;
    private stopTimer;
    flush(): Promise<void>;
    private sendWithRetry;
    close(): Promise<void>;
}
