import supertest from 'supertest';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildTestApp, closeTestApp, type TestContext } from './helpers.js';

describe('health and protocol-level behavior', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await buildTestApp();
  });

  afterAll(async () => {
    await closeTestApp(ctx);
  });

  it('GET /api/v1/health returns service metadata', async () => {
    const res = await supertest(ctx.app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      status: 'ok',
      service: 'aerodesk-api',
      version: '1.0.0',
    });
    expect(Number(res.body.uptimeSeconds)).toBeGreaterThanOrEqual(0);
    expect(new Date(res.body.timestamp).toString()).not.toBe('Invalid Date');
  });

  it('every response carries an X-Request-Id header', async () => {
    const res = await supertest(ctx.app).get('/api/v1/health');
    expect(res.headers['x-request-id']).toBeTruthy();
  });

  it('unknown routes return the standard error envelope', async () => {
    const res = await supertest(ctx.app).get('/api/v1/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.error).toMatchObject({ code: 'not_found' });
    expect(res.body.error.message).toContain('/api/v1/does-not-exist');
  });

  it('malformed JSON bodies produce a 400, not a 500', async () => {
    const res = await supertest(ctx.app)
      .post('/api/v1/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": broken');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('bad_request');
  });

  it('Zod validation failures list every offending field', async () => {
    const res = await supertest(ctx.app)
      .post('/api/v1/auth/register')
      .send({ email: 'not-an-email', password: 'short', firstName: '', lastName: 'X' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('validation_error');
    const paths = res.body.error.details.map((issue: { path: string }) => issue.path);
    expect(paths).toContain('email');
    expect(paths).toContain('password');
  });
});
