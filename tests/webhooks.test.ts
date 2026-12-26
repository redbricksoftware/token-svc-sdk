import { describe, expect, it } from '@jest/globals';
import { createHmac } from 'node:crypto';
import {
  createTokenSvcWebhookRouter,
  parseTokenSvcWebhookEvent,
  verifyTokenSvcWebhook,
} from '../src/webhooks/index.js';
import { MeterCapWindowENUM, WebhookEventTypeENUM } from '../src/types/enums.js';

function sign(payload: string, secret: string): string {
  return `sha256=${createHmac('sha256', secret).update(payload, 'utf8').digest('hex')}`;
}

describe('verifyTokenSvcWebhook', () => {
  const secret = 'whsec_test_123456';
  const rawBody = '{"event":"credit.threshold","orgId":"org-1"}';
  const eventId = 'evt_abc123';
  const timestamp = 1_700_000_000;

  it('verifies a valid V2 signature with default prefix', () => {
    const sigV2 = sign(`v2.${timestamp}.${eventId}.${rawBody}`, secret);
    const result = verifyTokenSvcWebhook({
      rawBody,
      secret,
      nowSec: timestamp + 10,
      headers: {
        'x-tokensvc-timestamp': String(timestamp),
        'x-tokensvc-event-id': eventId,
        'x-tokensvc-signature-v2': sigV2,
      },
    });
    expect(result).toEqual({ valid: true, version: 'v2', eventId, timestamp });
  });

  it('rejects expired V2 timestamps and tampered bodies', () => {
    const sigV2 = sign(`v2.${timestamp}.${eventId}.${rawBody}`, secret);
    expect(
      verifyTokenSvcWebhook({
        rawBody,
        secret,
        nowSec: timestamp + 301,
        headers: {
          'X-TokenSvc-Timestamp': String(timestamp),
          'X-TokenSvc-Event-Id': eventId,
          'X-TokenSvc-Signature-V2': sigV2,
        },
      }),
    ).toEqual({ valid: false, reason: 'timestamp outside tolerance' });

    expect(
      verifyTokenSvcWebhook({
        rawBody: rawBody + ' ',
        secret,
        nowSec: timestamp,
        headers: {
          'X-TokenSvc-Timestamp': String(timestamp),
          'X-TokenSvc-Event-Id': eventId,
          'X-TokenSvc-Signature-V2': sigV2,
        },
      }),
    ).toEqual({ valid: false, reason: 'invalid signature' });
  });

  it('rejects legacy V1 by default and allows it only when allowLegacyV1 is true', () => {
    const sigV1 = sign(rawBody, secret);
    const headers = new Headers({
      'X-TokenSvc-Signature': sigV1,
      'X-TokenSvc-Event-Id': eventId,
    });
    expect(verifyTokenSvcWebhook({ rawBody, secret, headers })).toEqual({
      valid: false,
      reason: 'missing v2 signature',
    });
    expect(
      verifyTokenSvcWebhook({ rawBody: Buffer.from(rawBody), secret, headers, allowLegacyV1: true }),
    ).toEqual({
      valid: true,
      version: 'v1',
      eventId,
      timestamp: null,
    });
    expect(
      verifyTokenSvcWebhook({ rawBody, secret, headers, allowLegacyV1: false }),
    ).toEqual({ valid: false, reason: 'missing v2 signature' });
  });

  it('supports custom headerPrefix', () => {
    const sigV2 = sign(`v2.${timestamp}.${eventId}.${rawBody}`, secret);
    const result = verifyTokenSvcWebhook({
      rawBody,
      secret,
      headerPrefix: 'X-MyApp',
      nowSec: timestamp,
      headers: {
        'X-MyApp-Timestamp': String(timestamp),
        'X-MyApp-Event-Id': eventId,
        'X-MyApp-Signature-V2': sigV2,
      },
    });
    expect(result).toEqual({ valid: true, version: 'v2', eventId, timestamp });
  });

  it('rejects missing secret, missing timestamp/eventId, non-numeric timestamp, and tampered V1 body', () => {
    const sigV2 = sign(`v2.${timestamp}.${eventId}.${rawBody}`, secret);
    expect(verifyTokenSvcWebhook({ rawBody, secret: '', headers: {} })).toEqual({
      valid: false,
      reason: 'missing secret',
    });
    expect(
      verifyTokenSvcWebhook({ rawBody, secret, headers: { 'X-TokenSvc-Signature-V2': sigV2 } }),
    ).toEqual({ valid: false, reason: 'missing or invalid timestamp' });
    expect(
      verifyTokenSvcWebhook({
        rawBody,
        secret,
        headers: { 'X-TokenSvc-Signature-V2': sigV2, 'X-TokenSvc-Timestamp': 'not-a-num' },
      }),
    ).toEqual({ valid: false, reason: 'missing or invalid timestamp' });
    expect(
      verifyTokenSvcWebhook({
        rawBody,
        secret,
        headers: { 'X-TokenSvc-Signature-V2': sigV2, 'X-TokenSvc-Timestamp': String(timestamp) },
      }),
    ).toEqual({ valid: false, reason: 'missing event id' });
    expect(
      verifyTokenSvcWebhook({
        rawBody: rawBody + '!',
        secret,
        allowLegacyV1: true,
        headers: { 'X-TokenSvc-Signature': sign(rawBody, secret) },
      }),
    ).toEqual({ valid: false, reason: 'invalid signature' });
    expect(verifyTokenSvcWebhook({ rawBody, secret, allowLegacyV1: true, headers: {} })).toEqual({
      valid: false,
      reason: 'missing signature',
    });
  });
});

describe('parseTokenSvcWebhookEvent', () => {
  it('parses and narrows credit, meter, and test webhook payloads', () => {
    const creditEv = parseTokenSvcWebhookEvent(
      JSON.stringify({
        eventType: WebhookEventTypeENUM.CREDIT_THRESHOLD_REACHED,
        occurredAt: '2026-12-25T00:00:00.000Z',
        orgId: 'org-1',
        periodKey: '2026-12',
        thresholdKind: 'PCT_75',
        spentCredits: '750',
        allotmentCredits: '1000',
        percent: 75,
      }),
    );
    expect(creditEv.eventType).toBe(WebhookEventTypeENUM.CREDIT_THRESHOLD_REACHED);
    if (creditEv.eventType === WebhookEventTypeENUM.CREDIT_THRESHOLD_REACHED) {
      expect(creditEv.percent).toBe(75);
    }

    const meterEv = parseTokenSvcWebhookEvent(
      Buffer.from(
        JSON.stringify({
          eventType: WebhookEventTypeENUM.METER_HARD_CAP_REACHED,
          occurredAt: '2026-12-25T00:00:00.000Z',
          orgId: 'org-1',
          capId: 'cap-1',
          meterSlug: 'seats',
          window: MeterCapWindowENUM.MONTH,
          windowKey: '2026-12',
          thresholdKind: 'HARD_CAP',
          usedMicro: '10000000',
          limitMicro: '10000000',
          usedDecimal: '10',
          limitDecimal: '10',
        }),
      ),
    );
    expect(meterEv.eventType).toBe(WebhookEventTypeENUM.METER_HARD_CAP_REACHED);
    if (meterEv.eventType === WebhookEventTypeENUM.METER_HARD_CAP_REACHED) {
      expect(meterEv.meterSlug).toBe('seats');
    }

    const testEv = parseTokenSvcWebhookEvent(
      JSON.stringify({
        eventType: WebhookEventTypeENUM.WEBHOOK_TEST,
        occurredAt: '2026-12-25T00:00:00.000Z',
        orgId: 'org-1',
        message: 'hello',
      }),
    );
    expect(testEv.eventType).toBe(WebhookEventTypeENUM.WEBHOOK_TEST);

    expect(() => parseTokenSvcWebhookEvent('{"foo":"bar"}')).toThrow(/missing string eventType/);
  });
});

describe('dual-secret rotation and createTokenSvcWebhookRouter', () => {
  const oldSecret = 'whsec_old_111';
  const newSecret = 'whsec_new_222';
  const eventId = 'evt_rot_1';
  const timestamp = 1_700_000_000;

  it('accepts either active secret during zero-downtime rotation', () => {
    const body = JSON.stringify({
      eventType: WebhookEventTypeENUM.WEBHOOK_TEST,
      occurredAt: '2026-12-25T00:00:00.000Z',
      orgId: 'org-1',
    });
    const sigOld = sign(`v2.${timestamp}.${eventId}.${body}`, oldSecret);
    const sigNew = sign(`v2.${timestamp}.${eventId}.${body}`, newSecret);

    expect(
      verifyTokenSvcWebhook({
        rawBody: body,
        secret: [newSecret, oldSecret],
        nowSec: timestamp,
        headers: {
          'X-TokenSvc-Timestamp': String(timestamp),
          'X-TokenSvc-Event-Id': eventId,
          'X-TokenSvc-Signature-V2': sigOld,
        },
      }),
    ).toEqual({ valid: true, version: 'v2', eventId, timestamp });

    expect(
      verifyTokenSvcWebhook({
        rawBody: body,
        secret: [newSecret, oldSecret],
        nowSec: timestamp,
        headers: {
          'X-TokenSvc-Timestamp': String(timestamp),
          'X-TokenSvc-Event-Id': eventId,
          'X-TokenSvc-Signature-V2': sigNew,
        },
      }),
    ).toEqual({ valid: true, version: 'v2', eventId, timestamp });

    expect(
      verifyTokenSvcWebhook({
        rawBody: body,
        secret: ['wrong_1', 'wrong_2'],
        nowSec: timestamp,
        headers: {
          'X-TokenSvc-Timestamp': String(timestamp),
          'X-TokenSvc-Event-Id': eventId,
          'X-TokenSvc-Signature-V2': sigNew,
        },
      }),
    ).toEqual({ valid: false, reason: 'invalid signature' });
  });

  it('routes verified typed events to matching handler and onAny', async () => {
    const seen: string[] = [];
    const router = createTokenSvcWebhookRouter({
      secret: [newSecret, oldSecret],
      handlers: {
        [WebhookEventTypeENUM.METER_HARD_CAP_REACHED]: (ev, meta) => {
          seen.push(`hard:${ev.meterSlug}:${meta.eventId}`);
        },
      },
      onAny: (ev) => {
        seen.push(`any:${ev.eventType}`);
      },
    });

    const body = JSON.stringify({
      eventType: WebhookEventTypeENUM.METER_HARD_CAP_REACHED,
      occurredAt: '2026-12-25T00:00:00.000Z',
      orgId: 'org-1',
      capId: 'cap-1',
      meterSlug: 'api-calls',
      window: MeterCapWindowENUM.DAY,
      windowKey: '2026-12-25',
      thresholdKind: 'HARD_CAP',
      usedMicro: '1000000',
      limitMicro: '1000000',
      usedDecimal: '1',
      limitDecimal: '1',
    });

    const okRes = await router.handle({
      rawBody: body,
      nowSec: timestamp,
      headers: {
        'X-TokenSvc-Timestamp': String(timestamp),
        'X-TokenSvc-Event-Id': eventId,
        'X-TokenSvc-Signature-V2': sign(`v2.${timestamp}.${eventId}.${body}`, oldSecret),
      },
    });
    expect(okRes.ok).toBe(true);
    if (okRes.ok) {
      expect(okRes.handled).toBe(true);
      expect(okRes.event.eventType).toBe(WebhookEventTypeENUM.METER_HARD_CAP_REACHED);
    }
    expect(seen).toEqual(['hard:api-calls:evt_rot_1', 'any:meter.hard_cap_reached']);

    const badSig = await router.handle({
      rawBody: body,
      nowSec: timestamp,
      headers: {
        'X-TokenSvc-Timestamp': String(timestamp),
        'X-TokenSvc-Event-Id': eventId,
        'X-TokenSvc-Signature-V2': 'sha256=deadbeef',
      },
    });
    expect(badSig).toMatchObject({ ok: false, status: 401 });

    const malformedBody = '{"notEventType":true}';
    const badPayload = await router.handle({
      rawBody: malformedBody,
      nowSec: timestamp,
      headers: {
        'X-TokenSvc-Timestamp': String(timestamp),
        'X-TokenSvc-Event-Id': eventId,
        'X-TokenSvc-Signature-V2': sign(`v2.${timestamp}.${eventId}.${malformedBody}`, newSecret),
      },
    });
    expect(badPayload).toMatchObject({ ok: false, status: 400 });
  });

  it('ignores prototype-chain properties when looking up event handlers', async () => {
    const router = createTokenSvcWebhookRouter({
      secret: newSecret,
      handlers: {},
    });
    const protoBody = JSON.stringify({ eventType: 'toString' });
    const res = await router.handle({
      rawBody: protoBody,
      nowSec: timestamp,
      headers: {
        'X-TokenSvc-Timestamp': String(timestamp),
        'X-TokenSvc-Event-Id': 'evt_proto',
        'X-TokenSvc-Signature-V2': sign(`v2.${timestamp}.evt_proto.${protoBody}`, newSecret),
      },
    });
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.handled).toBe(false);
    }
  });

  it('blocks empty V2 header downgrade, invalid toleranceSec, non-string rawBody, and future timestamps', () => {
    const body = '{"eventType":"webhook.test"}';
    const sigV1 = sign(body, newSecret);
    // Empty V2 header must NOT fall back to legacy V1 even when allowLegacyV1 is true.
    expect(
      verifyTokenSvcWebhook({
        rawBody: body,
        secret: newSecret,
        allowLegacyV1: true,
        headers: {
          'X-TokenSvc-Signature-V2': '',
          'X-TokenSvc-Signature': sigV1,
        },
      }),
    ).toEqual({ valid: false, reason: 'empty v2 signature' });

    expect(
      verifyTokenSvcWebhook({
        rawBody: body,
        secret: newSecret,
        toleranceSec: Number.NaN,
        headers: {},
      }),
    ).toEqual({ valid: false, reason: 'invalid tolerance' });

    expect(
      verifyTokenSvcWebhook({
        rawBody: body,
        secret: newSecret,
        toleranceSec: -5,
        headers: {},
      }),
    ).toEqual({ valid: false, reason: 'invalid tolerance' });

    expect(
      verifyTokenSvcWebhook({
        rawBody: 123 as unknown as string,
        secret: newSecret,
        headers: {},
      }),
    ).toEqual({ valid: false, reason: 'invalid rawBody' });

    const futureTs = timestamp + 301;
    const futureSig = sign(`v2.${futureTs}.${eventId}.${body}`, newSecret);
    expect(
      verifyTokenSvcWebhook({
        rawBody: body,
        secret: newSecret,
        nowSec: timestamp,
        headers: {
          'X-TokenSvc-Timestamp': String(futureTs),
          'X-TokenSvc-Event-Id': eventId,
          'X-TokenSvc-Signature-V2': futureSig,
        },
      }),
    ).toEqual({ valid: false, reason: 'timestamp outside tolerance' });

    expect(
      verifyTokenSvcWebhook({
        rawBody: body,
        secret: newSecret,
        nowSec: timestamp,
        headers: {
          'X-TokenSvc-Timestamp': '99999999999999999999',
          'X-TokenSvc-Event-Id': eventId,
          'X-TokenSvc-Signature-V2': futureSig,
        },
      }),
    ).toEqual({ valid: false, reason: 'invalid timestamp' });
  });
});
