import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { buildServer } from '../../src/server.js';
import { closeSql } from '../../src/db/client.js';

/** Reads are open to any origin; everything else answers only allow-listed web origins (#88). */

const FRONTEND = 'http://localhost:3000';
const EXTRA = 'https://my.example.org';
const OTHER = 'https://evil.example';

describe('CORS', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    process.env.CORS_ALLOWED_ORIGINS = EXTRA;
    app = (await buildServer({ logger: false })).fastify;
    await app.ready();
    delete process.env.CORS_ALLOWED_ORIGINS;
  });

  afterAll(async () => {
    await app.close();
    await closeSql();
  });

  const preflight = (url: string, origin: string, method: string) => app.inject({
    method: 'OPTIONS', url, headers: { origin, 'access-control-request-method': method },
  });

  it('lets any origin read the public index, without credentials', async () => {
    const res = await app.inject({ method: 'GET', url: '/api/v1/index', headers: { origin: OTHER } });
    expect(res.headers['access-control-allow-origin']).toBe('*');
    expect(res.headers['access-control-allow-credentials']).toBeUndefined();

    const pre = await preflight('/api/v1/search?q=x', OTHER, 'GET');
    expect(pre.headers['access-control-allow-origin']).toBe('*');
  });

  it('keeps the ARD protocol routes open to any origin, POST included', async () => {
    const res = await preflight('/api/ard/search', OTHER, 'POST');
    expect(res.headers['access-control-allow-origin']).toBe('*');
  });

  it.each([
    ['POST', '/api/v1/orgs'],
    ['PUT', '/api/v1/orgs/example'],
    ['DELETE', '/api/v1/orgs/example'],
    ['POST', '/auth/login'],
    ['POST', '/auth/exchange'],
    ['PATCH', '/api/v1/me'],
  ])('does not let another origin %s %s', async (method, url) => {
    const res = await preflight(url, OTHER, method);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
    expect(res.headers['access-control-allow-credentials']).toBeUndefined();
  });

  it('lets the web app call mutating routes with credentials', async () => {
    const res = await preflight('/api/v1/orgs', FRONTEND, 'POST');
    expect(res.headers['access-control-allow-origin']).toBe(FRONTEND);
    expect(res.headers['access-control-allow-credentials']).toBe('true');
    expect(res.headers.vary).toMatch(/origin/i);
  });

  it('lets a CORS_ALLOWED_ORIGINS origin call mutating routes, without credentials', async () => {
    const res = await preflight('/api/v1/orgs/example', EXTRA, 'PUT');
    expect(res.headers['access-control-allow-origin']).toBe(EXTRA);
    expect(res.headers['access-control-allow-credentials']).toBeUndefined();
  });
});
