import { describe, expect, it, jest } from '@jest/globals';
import { createTokenSvcClient, TokenSvcMeterBatcher } from '../src/client/index.js';
import type { PostAdminMeterEventDTO, PostMeterEventDTO } from '../src/types/dtos.js';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('TokenSvcMeterBatcher', () => {
  it('auto-populates idempotencyKey and flushes in maxBatchSize chunks', async () => {
    const sentBatches: Array<{ url: string; events: PostMeterEventDTO[] }> = [];
    const mockFetch = jest.fn<typeof fetch>().mockImplementation(async (input, init) => {
      const parsed = JSON.parse(String(init?.body)) as { events: PostMeterEventDTO[] };
      sentBatches.push({ url: String(input), events: parsed.events });
      return jsonResponse({ succeededCount: parsed.events.length, failedCount: 0, results: [] });
    });

    const client = createTokenSvcClient({
      baseUrl: 'http://token-svc:3001',
      apiKey: 'tok_live_org',
      fetch: mockFetch,
    });

    const flushedSizes: number[] = [];
    const batcher = new TokenSvcMeterBatcher({
      client,
      maxBatchSize: 2,
      flushIntervalMs: 0,
      onFlush: (_res, size) => flushedSizes.push(size),
    });

    batcher.enqueue({ meterSlug: 'api-calls', occurredAt: '2026-12-25T00:00:00.000Z', quantity: '1' });
    batcher.enqueue({
      meterSlug: 'api-calls',
      occurredAt: '2026-12-25T00:00:01.000Z',
      quantity: '2',
      idempotencyKey: 'custom-key',
    });
    batcher.enqueue({ meterSlug: 'api-calls', occurredAt: '2026-12-25T00:00:02.000Z', quantity: '3' });

    await batcher.close();

    expect(sentBatches).toHaveLength(2);
    expect(sentBatches[0].url).toBe('http://token-svc:3001/v1/meter-events/batch');
    expect(sentBatches[0].events).toHaveLength(2);
    expect(sentBatches[0].events[0].idempotencyKey).toBeTruthy();
    expect(sentBatches[0].events[1].idempotencyKey).toBe('custom-key');
    expect(sentBatches[1].events).toHaveLength(1);
    expect(flushedSizes).toEqual([2, 1]);
    expect(batcher.pendingCount).toBe(0);
  });

  it('retries 429 and 503 errors with backoff and supports admin mode', async () => {
    let attempts = 0;
    const mockFetch = jest.fn<typeof fetch>().mockImplementation(async (input) => {
      attempts++;
      expect(String(input)).toBe('http://token-svc:3001/v1/admin/meter-events/batch');
      if (attempts === 1) return jsonResponse({ message: 'rate limited' }, 429);
      if (attempts === 2) return jsonResponse({ message: 'unavailable' }, 503);
      return jsonResponse({ succeededCount: 1, failedCount: 0, results: [] });
    });

    const client = createTokenSvcClient({
      baseUrl: 'http://token-svc:3001',
      adminKey: 'tok_admin_test',
      fetch: mockFetch,
    });

    const onError = jest.fn();
    const onFlush = jest.fn();
    const batcher = new TokenSvcMeterBatcher<PostAdminMeterEventDTO>({
      client,
      mode: 'admin',
      maxBatchSize: 10,
      flushIntervalMs: 0,
      maxRetries: 3,
      retryBaseDelayMs: 5,
      onError,
      onFlush,
    });

    batcher.enqueue({ orgId: 'org-1', meterSlug: 'hours', occurredAt: '2026-12-25T00:00:00.000Z', quantity: '1.5' });
    await batcher.flush();

    expect(attempts).toBe(3);
    expect(onError).not.toHaveBeenCalled();
    expect(onFlush).toHaveBeenCalledTimes(1);
  });

  it('invokes onError immediately without retrying on non-retryable 400 error', async () => {
    const mockFetch = jest.fn<typeof fetch>().mockResolvedValue(jsonResponse({ message: 'bad event' }, 400));
    const client = createTokenSvcClient({
      baseUrl: 'http://token-svc:3001',
      apiKey: 'tok_live_org',
      fetch: mockFetch,
    });

    const onError = jest.fn();
    const batcher = new TokenSvcMeterBatcher({
      client,
      maxBatchSize: 10,
      flushIntervalMs: 0,
      maxRetries: 3,
      retryBaseDelayMs: 5,
      onError,
    });

    batcher.enqueue({ meterSlug: 'bad', occurredAt: '2026-12-25T00:00:00.000Z', quantity: '1' });
    await batcher.flush();

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledTimes(1);
  });

  it('does not retry non-retryable hard-cap 429 errors', async () => {
    for (const code of ['METER_HARD_CAP_EXCEEDED', 'CREDIT_LIMIT_EXCEEDED', 'HARD_CAP_EXCEEDED']) {
      const mockFetch = jest.fn<typeof fetch>().mockResolvedValue(jsonResponse({ code, message: 'cap hit' }, 429));
      const client = createTokenSvcClient({
        baseUrl: 'http://token-svc:3001',
        apiKey: 'tok_live_org',
        fetch: mockFetch,
      });
      const onError = jest.fn();
      const batcher = new TokenSvcMeterBatcher({
        client,
        maxBatchSize: 10,
        flushIntervalMs: 0,
        maxRetries: 3,
        retryBaseDelayMs: 5,
        onError,
      });
      batcher.enqueue({ meterSlug: 'api-calls', occurredAt: '2026-12-25T00:00:00.000Z', quantity: '1' });
      await batcher.flush();
      expect(mockFetch).toHaveBeenCalledTimes(1);
      expect(onError).toHaveBeenCalledTimes(1);
    }
  });

  it('drops excess events via onError when maxQueueSize is reached', async () => {
    let release!: () => void;
    const mockFetch = jest.fn<typeof fetch>().mockImplementation(
      () =>
        new Promise<Response>((resolve) => {
          release = () => resolve(jsonResponse({ succeededCount: 2, failedCount: 0, results: [] }));
        }),
    );
    const client = createTokenSvcClient({
      baseUrl: 'http://token-svc:3001',
      apiKey: 'tok_live_org',
      fetch: mockFetch,
    });
    const onError = jest.fn();
    const batcher = new TokenSvcMeterBatcher({
      client,
      maxBatchSize: 2,
      maxQueueSize: 2,
      flushIntervalMs: 0,
      onError,
    });

    // Events 1-2 trigger flush (spliced out synchronously into in-flight request).
    batcher.enqueue({ meterSlug: 'm', occurredAt: '2026-12-25T00:00:00.000Z', quantity: '1' });
    batcher.enqueue({ meterSlug: 'm', occurredAt: '2026-12-25T00:00:01.000Z', quantity: '2' });
    // Events 3-4 fill the buffer to maxQueueSize=2 while request 1 is in flight.
    batcher.enqueue({ meterSlug: 'm', occurredAt: '2026-12-25T00:00:02.000Z', quantity: '3' });
    batcher.enqueue({ meterSlug: 'm', occurredAt: '2026-12-25T00:00:03.000Z', quantity: '4' });
    // Event 5 overflows maxQueueSize=2 and is dropped via onError.
    batcher.enqueue({ meterSlug: 'm', occurredAt: '2026-12-25T00:00:04.000Z', quantity: '5' });

    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError.mock.calls[0]?.[1]).toHaveLength(1);
    // Wait one microtask so async buildHeaders() invokes mockFetch.
    await Promise.resolve();
    expect(mockFetch).toHaveBeenCalledTimes(1);
    // Resolve both the first flush and the second flush triggered by draining events 3-4.
    mockFetch.mockImplementation(() =>
      Promise.resolve(jsonResponse({ succeededCount: 2, failedCount: 0, results: [] })),
    );
    release();
    await batcher.close();
    expect(batcher.pendingCount).toBe(0);
  });

  it('serializes concurrent flush() calls and drains on periodic timer', async () => {
    let activeCalls = 0;
    let maxConcurrentCalls = 0;
    const mockFetch = jest.fn<typeof fetch>().mockImplementation(async (_input, init) => {
      activeCalls++;
      maxConcurrentCalls = Math.max(maxConcurrentCalls, activeCalls);
      await new Promise((r) => setTimeout(r, 15));
      activeCalls--;
      const parsed = JSON.parse(String(init?.body)) as { events: PostMeterEventDTO[] };
      return jsonResponse({ succeededCount: parsed.events.length, failedCount: 0, results: [] });
    });

    const client = createTokenSvcClient({
      baseUrl: 'http://token-svc:3001',
      apiKey: 'tok_live_org',
      fetch: mockFetch,
    });
    const batcher = new TokenSvcMeterBatcher({
      client,
      maxBatchSize: 1,
      flushIntervalMs: 0,
    });
    batcher.enqueue({ meterSlug: 'm', occurredAt: '2026-12-25T00:00:00.000Z', quantity: '1' });
    batcher.enqueue({ meterSlug: 'm', occurredAt: '2026-12-25T00:00:01.000Z', quantity: '2' });
    await Promise.all([batcher.flush(), batcher.flush(), batcher.flush()]);
    expect(maxConcurrentCalls).toBe(1);
    expect(batcher.pendingCount).toBe(0);

    const timerBatcher = new TokenSvcMeterBatcher({
      client,
      maxBatchSize: 10,
      flushIntervalMs: 15,
    });
    timerBatcher.enqueue({ meterSlug: 'm', occurredAt: '2026-12-25T00:00:02.000Z', quantity: '3' });
    await new Promise((r) => setTimeout(r, 50));
    expect(timerBatcher.pendingCount).toBe(0);
    await timerBatcher.close();
  });

  it('retries TypeError network failures, invokes onError after exhausting retries, and no-ops empty flush()', async () => {
    const mockFetch = jest
      .fn<typeof fetch>()
      .mockRejectedValueOnce(new TypeError('network reset'))
      .mockResolvedValueOnce(jsonResponse({ succeededCount: 1, failedCount: 0, results: [] }));
    const client = createTokenSvcClient({
      baseUrl: 'http://token-svc:3001',
      apiKey: 'tok_live_org',
      fetch: mockFetch,
    });
    const onError = jest.fn();
    const batcher = new TokenSvcMeterBatcher({
      client,
      maxBatchSize: 10,
      flushIntervalMs: 0,
      maxRetries: 1,
      retryBaseDelayMs: 1,
      onError,
    });

    await batcher.flush(); // empty buffer no-op
    expect(mockFetch).not.toHaveBeenCalled();

    batcher.enqueue({ meterSlug: 'm', occurredAt: '2026-12-25T00:00:00.000Z', quantity: '1' });
    await batcher.flush();
    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(onError).not.toHaveBeenCalled();

    // Exhaust retries permanently
    mockFetch.mockRejectedValue(new TypeError('still down'));
    batcher.enqueue({ meterSlug: 'm', occurredAt: '2026-12-25T00:00:01.000Z', quantity: '2' });
    await batcher.flush();
    expect(onError).toHaveBeenCalledTimes(1);
  });
});
