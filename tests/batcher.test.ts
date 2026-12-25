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
});
