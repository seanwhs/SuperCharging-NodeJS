import supertest from 'supertest';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildTestApp, closeTestApp, login, bearer, TEST_ADMIN, TEST_TRAVELER, type TestContext } from './helpers.js';

describe('authentication and identity', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await buildTestApp();
  });

  afterAll(async () => {
    await closeTestApp(ctx);
  });

  it('registers a new customer and returns a usable token', async () => {
    const res = await supertest(ctx.app).post('/api/v1/auth/register').send({
      email: 'new.rider@example.com',
      password: 'Sup3r-Secret-99',
      firstName: 'Kai',
      lastName: 'Ng',
    });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('customer');
    expect(res.body.user.email).toBe('new.rider@example.com');
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(typeof res.body.token).toBe('string');
    expect(res.body.token.split('.')).toHaveLength(3);
  });

  it('normalizes emails to lowercase', async () => {
    const res = await supertest(ctx.app).post('/api/v1/auth/register').send({
      email: '  Mixed.Case@EXAMPLE.com  ',
      password: 'An0ther-Pass-1',
      firstName: 'Jo',
      lastName: 'Lim',
    });
    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe('mixed.case@example.com');
  });

  it('rejects duplicate emails with 409', async () => {
    const res = await supertest(ctx.app).post('/api/v1/auth/register').send({
      email: 'new.rider@example.com',
      password: 'Sup3r-Secret-99',
      firstName: 'Re',
      lastName: 'Try',
    });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('conflict');
  });

  it('logs in with valid credentials', async () => {
    const res = await supertest(ctx.app).post('/api/v1/auth/login').send(TEST_TRAVELER);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(TEST_TRAVELER.email);
    expect(res.body.token).toBeTruthy();
  });

  it('returns the same 401 for unknown email and wrong password', async () => {
    const unknownEmail = await supertest(ctx.app).post('/api/v1/auth/login').send({
      email: 'nobody@example.com',
      password: 'Whatever-123',
    });
    const wrongPassword = await supertest(ctx.app)
      .post('/api/v1/auth/login')
      .send({ email: TEST_TRAVELER.email, password: 'Definitely-Wrong-1' });
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.body.error.message).toBe(wrongPassword.body.error.message);
  });

  it('seeds an admin account that gets an admin token', async () => {
    const token = await login(ctx.app, TEST_ADMIN);
    const res = await supertest(ctx.app).get('/api/v1/auth/me').set(bearer(token));
    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('admin');
  });

  it('GET /me without a token is 401 with the standard envelope', async () => {
    const res = await supertest(ctx.app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('unauthorized');
  });

  it('rejects tampered tokens', async () => {
    const token = await login(ctx.app, TEST_TRAVELER);
    const tampered = `${token.slice(0, -3)}abc`;
    const res = await supertest(ctx.app).get('/api/v1/auth/me').set(bearer(tampered));
    expect(res.status).toBe(401);
  });
});
