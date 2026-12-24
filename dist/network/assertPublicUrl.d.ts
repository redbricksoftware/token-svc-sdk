export interface PublicUrlOptions {
    allowedSchemes?: ReadonlySet<string>;
    /** default true — reject 'localhost' and *.localhost regardless of resolution */
    rejectLoopbackHostname?: boolean;
    /** DNS lookup deadline in ms for the DNS-name branch of assertPublicUrlAsync. Default 3000. */
    dnsTimeoutMs?: number;
}
/**
 * Validate that `rawUrl` is a public, non-loopback, non-private target.
 *
 * IMPORTANT (DTO-SEC-018 — TOCTOU): this validates the addresses observed AT
 * CHECK TIME only. A caller that afterward performs a normal fetch BY HOSTNAME
 * triggers a SECOND DNS resolution, which a hostile resolver can answer with a
 * private/IMDS address (classic DNS-rebinding). Passing this check does NOT by
 * itself make a subsequent unpinned fetch safe. To close that window, use
 * {@link assertPublicUrlResolved} and socket-pin the connection to one of the
 * vetted IPs it returns (svc's `fetchPinned` does exactly this).
 */
export declare function assertPublicUrlAsync(rawUrl: string, field: string, options?: PublicUrlOptions): Promise<void>;
/**
 * Like {@link assertPublicUrlAsync}, but RETURNS the vetted IP address(es) so
 * the caller can socket-pin the outbound connection to a validated address and
 * close the TOCTOU / DNS-rebinding window (DTO-SEC-018). For a literal-IP URL
 * this is the single normalized literal; for a DNS name it is every resolved
 * A/AAAA address (all of which passed the blocklist). Callers that fetch by
 * hostname instead of pinning remain exposed to rebinding.
 */
export declare function assertPublicUrlResolved(rawUrl: string, field: string, options?: PublicUrlOptions): Promise<string[]>;
/** Sync variant — catches literal/numeric IPs and loopback names but cannot resolve DNS (misses rebinding). Use only where async is impossible. */
export declare function assertPublicUrlSync(rawUrl: string, field: string, options?: PublicUrlOptions): void;
