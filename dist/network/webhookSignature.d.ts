export declare function signWebhookBody(body: string, secret: string): string;
export declare function verifyWebhookSignature(body: string, header: string, secret: string): boolean;
/**
 * Accepts ISO-8601 datetime OR a unix-epoch-seconds integer string. Returns epoch ms, or null.
 *
 * The 9-digit lower bound in `/^\d{9,11}$/` corresponds to 2001-09-09 (Unix time 1 000 000 000).
 * This intentionally rejects 8-digit-and-under numbers, which would be pre-Y2K38 era timestamps
 * that no real webhook vendor should send. An 8-digit value (e.g. a numeric payload field
 * accidentally passed as the timestamp) falls through to `Date.parse`, which treats it as a
 * year-only or plain-number string and typically returns NaN → null, keeping the result safe.
 * The regex accepts 9–11 digit values; the 11-digit ceiling (99999999999 ≈ year 5138) leaves room
 * for timestamps well beyond the foreseeable 32-bit Unix epoch rollover in 2038 without accepting
 * 13-digit millisecond values (which are handled by the ISO-8601 / Date.parse path instead).
 */
export declare function parseWebhookTimestamp(raw: string): number | null;
