import { type TokenSvcProxyBaseOptions } from './path-guard.js';
export interface FetchProxyHandlerOptions extends TokenSvcProxyBaseOptions {
    /** Optional hook to add extra trusted upstream headers per request. */
    getUpstreamHeaders?: (request: Request) => Record<string, string> | Promise<Record<string, string>>;
}
/**
 * Web-standard `(Request) => Promise<Response>` reverse-proxy handler for
 * Next.js App Router, Remix, Hono, Edge, Bun, or Deno backends.
 *
 * Drops browser cookies and inbound Authorization / X-Admin-Key headers,
 * blocks internal-only paths with 403, and injects the server-side key.
 * Always wrap this handler in your own authentication/authorization guard.
 */
export declare function createFetchProxyHandler(options: FetchProxyHandlerOptions): (request: Request) => Promise<Response>;
