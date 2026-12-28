import supertest from 'supertest';
import { randomUUID } from 'node:crypto';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import {
  buildTestApp,
  closeTestApp,
  login,
  bearer,
  TEST_ADMIN,
  TEST_TRAVELER,
  type TestContext,
} from './helpers.js';

describe('flight catalog, search, and admin CRUD', () => {
  let ctx: TestContext;
  let adminToken: string;
  let travelerToken: string;

  beforeAll(async () => {
    ctx = await buildTestApp();
    adminToken = await login(ctx.app, TEST_ADMIN);
    travelerToken = await login(ctx.app, TEST_TRAVELER);
  });

  afterAll(async () => {
    await closeTestApp(ctx);
  });

  it('lists flights with pagination metadata', async () => {
    const res = await supertest(ctx.app).get('/api/v1/flights?pageSize=5&page=1');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(5);
    expect(res.body.pagination).toMatchObject({ page: 1, pageSize: 5, total: 18, totalPages: 4 });
  });

  it('filters by route using aliased airport associations', async () => {
    const res = await supertest(ctx.app).get('/api/v1/flights?from=SIN&to=SYD');
    expect(res.status).toBe(200);
    expect(res.body.pagination.total).toBe(1);
    expect(res.body.data[0].flightNumber).toBe('SL601');
    expect(res.body.data[0].departureAirport.code).toBe('SIN');
    expect(res.body.data[0].arrivalAirport.code).toBe('SYD');
  });

  it('filters by airline code through the airline association', async () => {
    const res = await supertest(ctx.app).get('/api/v1/flights?airlineCode=OJ');
    expect(res.status).toBe(200);
    expect(res.body.pagination.total).toBe(3);
    for (const flight of res.body.data) {
      expect(flight.airline.code).toBe('OJ');
    }
  });

  it('filters by UTC departure date', async () => {
    const all = await supertest(ctx.app).get('/api/v1/flights?pageSize=100');
    const target = all.body.data.find((f: { flightNumber: string }) => f.flightNumber === 'SL501');
    const utcDate = target.departureTime.slice(0, 10);

    const res = await supertest(ctx.app).get(`/api/v1/flights?date=${utcDate}`);
    expect(res.status).toBe(200);
    const numbers = res.body.data.map((f: { flightNumber: string }) => f.flightNumber);
    expect(numbers).toContain('SL501');
    for (const flight of res.body.data) {
      expect(flight.departureTime.startsWith(utcDate)).toBe(true);
    }
  });

  it('sorts by price ascending and descending', async () => {
    const asc = await supertest(ctx.app).get('/api/v1/flights?sort=price_asc');
    const desc = await supertest(ctx.app).get('/api/v1/flights?sort=price_desc');
    const ascPrices = asc.body.data.map((f: { priceCents: number }) => f.priceCents);
    const descPrices = desc.body.data.map((f: { priceCents: number }) => f.priceCents);
    expect(ascPrices).toEqual([...ascPrices].sort((a, b) => a - b));
    expect(descPrices).toEqual([...descPrices].sort((a, b) => b - a));
    expect(ascPrices[0]).toBe(8900);
  });

  it('combines route + price band filters', async () => {
    const res = await supertest(ctx.app).get('/api/v1/flights?from=SIN&minPriceCents=20000&maxPriceCents=44000');
    const numbers = res.body.data.map((f: { flightNumber: string }) => f.flightNumber);
    expect(numbers).toContain('SL301');
    expect(numbers).toContain('SL501');
    expect(numbers).not.toContain('SL101');
    expect(numbers).not.toContain('SL601');
  });

  it('creates a flight as admin and validates every reference', async () => {
    const [airlines, airports, airplanes] = await Promise.all([
      supertest(ctx.app).get('/api/v1/airlines'),
      supertest(ctx.app).get('/api/v1/airports'),
      supertest(ctx.app).get('/api/v1/airplanes'),
    ]);
    const airline = airlines.body.data.find((a: { code: string }) => a.code === 'SL');
    const sin = airports.body.data.find((a: { code: string }) => a.code === 'SIN');
    const kul = airports.body.data.find((a: { code: string }) => a.code === 'KUL');
    const plane = airplanes.body.data.find((p: { modelNumber: string }) => p.modelNumber === 'A320neo');

    const departure = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
    departure.setUTCHours(5, 30, 0, 0);
    const arrival = new Date(departure.getTime() + 75 * 60 * 1000);

    const res = await supertest(ctx.app)
      .post('/api/v1/flights')
      .set(bearer(adminToken))
      .send({
        flightNumber: 'SL199',
        airlineId: airline.id,
        departureAirportId: sin.id,
        arrivalAirportId: kul.id,
        airplaneId: plane.id,
        departureTime: departure.toISOString(),
        arrivalTime: arrival.toISOString(),
        priceCents: 9900,
      });
    expect(res.status).toBe(201);
    expect(res.body.data.flightNumber).toBe('SL199');
    expect(res.body.data.status).toBe('scheduled');
  });

  it('rejects creation with unknown references, listing the missing fields', async () => {
    const res = await supertest(ctx.app)
      .post('/api/v1/flights')
      .set(bearer(adminToken))
      .send({
        flightNumber: 'SL198',
        airlineId: randomUUID(),
        departureAirportId: randomUUID(),
        arrivalAirportId: randomUUID(),
        airplaneId: randomUUID(),
        departureTime: new Date().toISOString(),
        arrivalTime: new Date(Date.now() + 3600_000).toISOString(),
        priceCents: 9900,
      });
    expect(res.status).toBe(400);
    expect(res.body.error.details.missing).toEqual(
      expect.arrayContaining(['airlineId', 'airplaneId']),
    );
  });

  it('rejects duplicate flight numbers with 409', async () => {
    const flights = await supertest(ctx.app).get('/api/v1/flights?pageSize=100');
    const existing = flights.body.data[0];
    const res = await supertest(ctx.app)
      .post('/api/v1/flights')
      .set(bearer(adminToken))
      .send({
        flightNumber: existing.flightNumber,
        airlineId: existing.airlineId,
        departureAirportId: existing.departureAirportId,
        arrivalAirportId: existing.arrivalAirportId,
        airplaneId: existing.airplaneId,
        departureTime: existing.departureTime,
        arrivalTime: existing.arrivalTime,
        priceCents: existing.priceCents,
      });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('conflict');
  });

  it('forbids travelers and anonymous users from creating flights', async () => {
    const anonymous = await supertest(ctx.app).post('/api/v1/flights').send({});
    const traveler = await supertest(ctx.app)
      .post('/api/v1/flights')
      .set(bearer(travelerToken))
      .send({});
    expect(anonymous.status).toBe(401);
    expect(traveler.status).toBe(403);
    expect(traveler.body.error.code).toBe('forbidden');
  });

  it('patches flight status with state-transition rules', async () => {
    const flights = await supertest(ctx.app).get('/api/v1/flights?pageSize=100');
    const target = flights.body.data.find(
      (f: { flightNumber: string }) => f.flightNumber === 'SL801',
    );

    const boarding = await supertest(ctx.app)
      .patch(`/api/v1/flights/${target.id}/status`)
      .set(bearer(adminToken))
      .send({ status: 'boarding' });
    expect(boarding.status).toBe(200);
    expect(boarding.body.data.status).toBe('boarding');

    const cancelled = await supertest(ctx.app)
      .patch(`/api/v1/flights/${target.id}/status`)
      .set(bearer(adminToken))
      .send({ status: 'cancelled' });
    expect(cancelled.status).toBe(200);

    const revive = await supertest(ctx.app)
      .patch(`/api/v1/flights/${target.id}/status`)
      .set(bearer(adminToken))
      .send({ status: 'scheduled' });
    expect(revive.status).toBe(409);
  });

  it('blocks deleting a flight that has confirmed bookings', async () => {
    const res = await supertest(ctx.app)
      .delete(`/api/v1/flights/${(await getFlight('SL101')).id}`)
      .set(bearer(adminToken));
    expect(res.status).toBe(409);
    expect(res.body.error.details.confirmedBookings).toBeGreaterThan(0);
  });

  it('deletes an unused flight', async () => {
    const flights = await supertest(ctx.app).get('/api/v1/flights?pageSize=100');
    const target = flights.body.data.find(
      (f: { flightNumber: string }) => f.flightNumber === 'SL199',
    );
    const res = await supertest(ctx.app)
      .delete(`/api/v1/flights/${target.id}`)
      .set(bearer(adminToken));
    expect(res.status).toBe(204);
    const after = await supertest(ctx.app).get(`/api/v1/flights/${target.id}`);
    expect(after.status).toBe(404);
  });

  async function getFlight(flightNumber: string): Promise<{ id: string; airlineId: string; departureAirportId: string; arrivalAirportId: string; airplaneId: string; departureTime: string; arrivalTime: string; priceCents: number; flightNumber: string }> {
    const res = await supertest(ctx.app).get('/api/v1/flights?pageSize=100');
    return res.body.data.find(
      (f: { flightNumber: string }) => f.flightNumber === flightNumber,
    );
  }
});
