/**
 * Node's `new URL()` does NOT canonicalize numeric IPv4 forms the way browsers do:
 * `http://2130706433/` keeps hostname '2130706433'. dns.lookup() of that string is
 * undefined behavior. Normalize decimal / hex / octal / dotted-mixed numeric hosts to
 * canonical dotted-quad here so the IP blocklist can see them, and so a caller that
 * PINS the returned value hands its socket layer a real address rather than an
 * encoding. Returns the original hostname unchanged if it is not an IP in any form.
 *
 * The canonicalization delegates to the SAME `ipaddr.js` parser `isBlockedIp` uses,
 * so there is exactly one notion of "what counts as an address" in the package.
 *
 * Until 2026-08-06 this function opened with `if (ipaddr.isValid(hostname)) return
 * hostname` on the belief that only a canonical textual IP satisfies `isValid`. It
 * does not: ipaddr.js's IPv4 parser implements the classic inet_aton encodings
 * itself, so `isValid('0x7f000001')` is TRUE and every form the fold below targets
 * returned unchanged — the fold was unreachable and the function was a no-op for its
 * entire stated purpose (measured against ipaddr.js 2.4.0). runner's
 * `canonicalizeIpLiteral()` in `src/components/shared/net/pinnedHost.ts` was a local
 * stand-in for this and goes inert now that the shared helper works.
 */
export declare function normalizeNumericHost(hostname: string): string;
