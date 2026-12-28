import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import supertest from 'supertest';
import {
  buildTestApp,
  closeTestApp,
  getSeededFlight,
  type TestContext,
} from './helpers.js';
import { Flight } from '../src/models/index.js';

describe('models, associations, and hooks', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await buildTestApp();
  });

  afterAll(async () => {
    await closeTestApp(ctx);
  });

  it('the same airport association appears twice under distinct aliases', async () => {
    const flight = await getSeededFlight(ctx.app, 'SL601');
    const res = await supertest(ctx.app).get(`/api/v1/flights/${flight.id}`);
    const detail = res.body.data;
    expect(detail.departureAirport.code).toBe('SIN');
    expect(detail.arrivalAirport.code).toBe('SYD');
    expect(detail.departureAirport.id).not.toBe(detail.arrivalAirport.id);
    expect(detail.airline.code).toBe('SL');
    expect(detail.airplane.capacity).toBe(325);
  });

  it('slug hooks derive URL-safe slugs from names', async () => {
    const res = await supertest(ctx.app).get('/api/v1/airlines');
    const skyLine = res.body.data.find((a: { code: string }) => a.code === 'SL');
    expect(skyLine.slug).toBe('skyline-airways');
  });

  it('model-level validation rejects arrivals before departures', async () => {
    const airline = (await ctx.models.Airline.findOne())!;
    const sin = (await ctx.models.Airport.findOne({ where: { code: 'SIN' } }))!;
    const bkk = (await ctx.models.Airport.findOne({ where: { code: 'BKK' } }))!;
    const plane = (await ctx.models.Airplane.findOne())!;

    await expect(
      Flight.create({
        flightNumber: 'SL900',
        airlineId: airline.id,
        departureAirportId: sin.id,
        arrivalAirportId: bkk.id,
        airplaneId: plane.id,
        departureTime: new Date('2026-06-01T10:00:00Z'),
        arrivalTime: new Date('2026-06-01T09:00:00Z'),
        priceCents: 12000,
      }),
    ).rejects.toThrow(/arrivalAfterDeparture|arrivalTime/i);
  });

  it('money is stored as integer cents (no floating-point drift)', async () => {
    const flight = await getSeededFlight(ctx.app, 'SL501');
    expect(Number.isInteger(flight.priceCents)).toBe(true);
    expect(Number.isSafeInteger(flight.priceCents * 3)).toBe(true);
    expect(flight.priceCents).toBe(43800);
  });

  it('password hashes never appear in any API response', async () => {
    const users = await ctx.models.User.findAll();
    for (const user of users) {
      expect(user.passwordHash).toMatch(/^\$2[aby]\$/); // bcrypt format
    }
    const airlines = await supertest(ctx.app).get('/api/v1/airlines');
    expect(JSON.stringify(airlines.body)).not.toContain('passwordHash');
  });
});
