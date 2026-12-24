import type { IncomingMessage, ServerResponse } from 'node:http';
import { type TokenSvcProxyBaseOptions } from './path-guard.js';
export interface NodeProxyRequest extends IncomingMessage {
    /** Pre-parsed body when mounted behind Express `express.json()` or NestJS. */
    body?: unknown;
    /** Optional Express originalUrl/path fallback. */
    originalUrl?: string;
}
export interface NodeProxyHandlerOptions extends TokenSvcProxyBaseOptions {
    /** Optional hook to add extra trusted upstream headers per request. */
    getUpstreamHeaders?: (req: NodeProxyRequest) => Record<string, string> | Promise<Record<string, string>>;
}
/**
 * Node.js `(req, res) => Promise<void>` reverse-proxy handler compatible with
 * Express, NestJS, Fastify (raw reply), and plain `node:http` servers.
 *
 * Drops browser cookies and inbound Authorization / X-Admin-Key headers,
 * blocks internal-only paths with 403, and injects the server-side key.
 * Always wrap this handler in your own authentication/authorization guard.
 */
export declare function createNodeProxyHandler(options: NodeProxyHandlerOptions): (req: NodeProxyRequest, res: ServerResponse) => Promise<void>;
