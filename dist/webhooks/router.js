import { parseTokenSvcWebhookEvent, verifyTokenSvcWebhook, } from './verify.js';
/**
 * Builds a typed webhook verifier and dispatcher for `token-svc` webhooks.
 * Returns `{ ok: false, status: 401, reason }` on signature failure and
 * `{ ok: false, status: 400, reason }` on malformed JSON/payloads.
 */
export function createTokenSvcWebhookRouter(options) {
    return {
        async handle(input) {
            const verification = verifyTokenSvcWebhook({
                rawBody: input.rawBody,
                headers: input.headers,
                secret: options.secret,
                headerPrefix: options.headerPrefix,
                toleranceSec: options.toleranceSec,
                allowLegacyV1: options.allowLegacyV1,
                nowSec: input.nowSec,
            });
            if (!verification.valid) {
                return { ok: false, status: 401, reason: verification.reason };
            }
            let event;
            try {
                event = parseTokenSvcWebhookEvent(input.rawBody);
            }
            catch (err) {
                return {
                    ok: false,
                    status: 400,
                    reason: err instanceof Error ? err.message : 'invalid webhook payload',
                };
            }
            const meta = {
                version: verification.version,
                eventId: verification.eventId,
                timestamp: verification.timestamp,
            };
            let handled = false;
            const handler = options.handlers?.[event.eventType];
            if (handler) {
                await handler(event, meta);
                handled = true;
            }
            if (options.onAny) {
                await options.onAny(event, meta);
                handled = true;
            }
            return { ok: true, event, meta, handled };
        },
    };
}
