import { describe, expect, it } from '@jest/globals';
import { createHmac } from 'node:crypto';
import { verifyTokenSvcWebhook } from '../src/webhooks/index.js';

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

  it('supports legacy V1 fallback and can disable it', () => {
    const sigV1 = sign(rawBody, secret);
    const headers = new Headers({
      'X-TokenSvc-Signature': sigV1,
      'X-TokenSvc-Event-Id': eventId,
    });
    expect(verifyTokenSvcWebhook({ rawBody: Buffer.from(rawBody), secret, headers })).toEqual({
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
        headers: { 'X-TokenSvc-Signature': sign(rawBody, secret) },
      }),
    ).toEqual({ valid: false, reason: 'invalid signature' });
    expect(verifyTokenSvcWebhook({ rawBody, secret, headers: {} })).toEqual({
      valid: false,
      reason: 'missing signature',
    });
  });
});
