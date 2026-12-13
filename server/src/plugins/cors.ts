import cors from '@fastify/cors';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { buildConfig } from '../config/index.js';

/** The public read surface: any origin may call it, without credentials. */
function isPublicRead(request: FastifyRequest): boolean {
  const method = request.method === 'OPTIONS'
    ? String(request.headers['access-control-request-method'] ?? '').toUpperCase()
    : request.method;
  return method === 'GET' || method === 'HEAD' || /^\/api\/ard(\/|\?|$)/.test(request.url);
}

/**
 * CORS. Reads (GET/HEAD) and the ARD protocol routes are open to every origin
 * with `*`. Every other route answers only the web app (FRONTEND_URL) and the
 * origins in CORS_ALLOWED_ORIGINS, so a third-party page cannot drive a
 * signed-in visitor's browser through mutating or authenticated calls (#88).
 *
 * Only FRONTEND_URL may send credentials (cookies): its OAuth callback page
 * POSTs to /auth/exchange with the HttpOnly login nonce cookie.
 */
export async function registerCors(fastify: FastifyInstance): Promise<void> {
  const config = buildConfig();
  const frontendOrigin = new URL(config.frontendUrl).origin;
  const allowed = new Set([frontendOrigin, ...config.corsAllowedOrigins]);
  await fastify.register(cors, {
    delegator: (request, callback) => {
      const origin = request.headers.origin;
      const trusted = origin !== undefined && allowed.has(origin);
      callback(null, {
        origin: trusted ? origin : isPublicRead(request) ? '*' : false,
        credentials: origin === frontendOrigin,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS', 'HEAD'],
        allowedHeaders: ['Content-Type', 'Authorization'],
      });
    },
  });
}
