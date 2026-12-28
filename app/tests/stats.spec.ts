import supertest from 'supertest';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildTestApp, closeTestApp, type TestContext } from './helpers.js';

describe('aggregations and raw SQL analytics', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await buildTestApp();
  });

  afterAll(async () => {
    await closeTestApp(ctx);
  });

  it('overview counts match direct model queries and seeded values', async () => {
    const res = await supertest(ctx.app).get('/api/v1/stats/overview');
    expect(res.status).toBe(200);
    const stats = res.body.data;

    expect(stats.airlines).toBe(3);
    expect(stats.airports).toBe(9);
    expect(stats.airplanes).toBe(6);
    expect(stats.flights).toBe(18);
    expect(stats.users).toBe(2);
    expect(stats.bookings).toEqual({ confirmed: 3, cancelled: 1 });

    const directConfirmed = await ctx.models.Booking.count({ where: { status: 'confirmed' } });
    const directRevenue =
      (await ctx.models.Booking.sum('totalPriceCents', { where: { status: 'confirmed' } })) ?? 0;
    expect(stats.bookings.confirmed).toBe(directConfirmed);
    expect(stats.revenueCents).toBe(directRevenue);
    // 8900×2 + round(15600×2.5) + round(24500×2.5)
    expect(stats.revenueCents).toBe(17800 + 39000 + 61250);
    expect(stats.seatsSold).toBe(4);
  });

  it('top-routes aggregates bookings per route with revenue', async () => {
    const res = await supertest(ctx.app).get('/api/v1/stats/top-routes');
    expect(res.status).toBe(200);
    const routes = res.body.data;
    expect(routes.length).toBeGreaterThan(0);

    const sinKul = routes.find((r: { from: string; to: string }) => r.from === 'SIN' && r.to === 'KUL');
    expect(sinKul).toBeTruthy();
    expect(sinKul.bookings).toBe(1);
    expect(sinKul.seatsSold).toBe(2);
    expect(sinKul.revenueCents).toBe(17800);
    expect(sinKul.toCity).toBe('Kuala Lumpur');

    for (const route of routes) {
      expect(route.bookings).toBeGreaterThan(0);
      expect(Number(route.revenueCents)).toBeGreaterThan(0);
    }
  });

  it('load-factor computes seatsSold / capacity per flight', async () => {
    const res = await supertest(ctx.app).get('/api/v1/stats/load-factor');
    expect(res.status).toBe(200);

    const sl101 = res.body.data.find(
      (row: { flightNumber: string }) => row.flightNumber === 'SL101',
    );
    expect(sl101).toBeTruthy();
    expect(sl101.capacity).toBe(186);
    expect(sl101.seatsSold).toBe(2);
    expect(sl101.loadFactor).toBeCloseTo(2 / 186, 2);

    for (const row of res.body.data) {
      expect(row.loadFactor).toBeLessThanOrEqual(1);
    }
  });
});
