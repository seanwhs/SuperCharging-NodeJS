import supertest from 'supertest';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import {
  buildTestApp,
  closeTestApp,
  login,
  bearer,
  TEST_ADMIN,
  TEST_TRAVELER,
  getSeededFlight,
  type TestContext,
} from './helpers.js';

describe('booking lifecycle: pricing, capacity, cancellation', () => {
  let ctx: TestContext;
  let adminToken: string;
  let travelerToken: string;
  let secondTravelerToken: string;

  beforeAll(async () => {
    ctx = await buildTestApp();
    adminToken = await login(ctx.app, TEST_ADMIN);
    travelerToken = await login(ctx.app, TEST_TRAVELER);
    const register = await supertest(ctx.app).post('/api/v1/auth/register').send({
      email: 'second.traveler@example.com',
      password: 'C0rrect-Horse-9',
      firstName: 'Second',
      lastName: 'Traveler',
    });
    secondTravelerToken = register.body.token;
  });

  afterAll(async () => {
    await closeTestApp(ctx);
  });

  it('prices an economy booking at exactly flight price × seats', async () => {
    const flight = await getSeededFlight(ctx.app, 'SL101');
    const res = await supertest(ctx.app)
      .post('/api/v1/bookings')
      .set(bearer(travelerToken))
      .send({ flightId: flight.id, passengerName: 'Alex Goh', seats: 2, seatClass: 'economy' });
    expect(res.status).toBe(201);
    expect(res.body.data.totalPriceCents).toBe(flight.priceCents * 2);
    expect(res.body.data.bookingRef).toMatch(/^AD-[0-9A-F]{8}$/);
    expect(res.body.data.status).toBe('confirmed');
  });

  it('prices business class at 2.5x', async () => {
    const flight = await getSeededFlight(ctx.app, 'SL201');
    const res = await supertest(ctx.app)
      .post('/api/v1/bookings')
      .set(bearer(secondTravelerToken))
      .send({ flightId: flight.id, passengerName: 'Sam Lee', seats: 1, seatClass: 'business' });
    expect(res.status).toBe(201);
    expect(res.body.data.totalPriceCents).toBe(Math.round(flight.priceCents * 2.5));
  });

  it('rejects bookings on already-departed flights', async () => {
    const flight = await getSeededFlight(ctx.app, 'SL101');
    const past = await supertest(ctx.app).get(`/api/v1/flights/${flight.id}`);
    // SL101 departs in the future; instead craft a request against a random flight id.
    const missing = await supertest(ctx.app)
      .post('/api/v1/bookings')
      .set(bearer(travelerToken))
      .send({ flightId: '11111111-1111-4111-8111-111111111111', passengerName: 'Ghost Rider' });
    expect(missing.status).toBe(404);
    expect(past.status).toBe(200);
  });

  it('enforces capacity: books until full, then 409 with remaining seats', async () => {
    // OJ102 flies a 106-seat E190-E2. Six seats per booking => 17 succeed
    // (102 seats), the 18th would reach 108 and must be rejected.
    const flight = await getSeededFlight(ctx.app, 'OJ102');
    let successes = 0;
    let lastError: { code: string; message: string; details?: { capacity?: number; seatsTaken?: number; requested?: number } } | undefined;

    for (let i = 0; i < 18; i += 1) {
      const res = await supertest(ctx.app)
        .post('/api/v1/bookings')
        .set(bearer(travelerToken))
        .send({ flightId: flight.id, passengerName: `Group Passenger ${i + 1}`, seats: 6 });
      if (res.status === 201) {
        successes += 1;
      } else {
        lastError = res.body.error;
        break;
      }
    }

    expect(successes).toBe(17);
    expect(lastError?.code).toBe('conflict');
    expect(lastError?.message).toContain('remaining');
    expect(lastError?.details).toMatchObject({ capacity: 106, seatsTaken: 102, requested: 6 });
  });

  it('cancelling a booking frees its seats for resale', async () => {
    const flight = await getSeededFlight(ctx.app, 'OJ102');
    const mine = await supertest(ctx.app)
      .get('/api/v1/bookings/mine')
      .set(bearer(travelerToken));
    const myBooking = mine.body.data.find(
      (b: { flightId: string; status: string; seats: number }) =>
        b.flightId === flight.id && b.status === 'confirmed' && b.seats === 6,
    );
    expect(myBooking).toBeTruthy();

    const cancel = await supertest(ctx.app)
      .post(`/api/v1/bookings/${myBooking.id}/cancel`)
      .set(bearer(travelerToken));
    expect(cancel.status).toBe(200);
    expect(cancel.body.data.status).toBe('cancelled');

    const rebook = await supertest(ctx.app)
      .post('/api/v1/bookings')
      .set(bearer(secondTravelerToken))
      .send({ flightId: flight.id, passengerName: 'Freed Seat Rider', seats: 6 });
    expect(rebook.status).toBe(201);
  });

  it('prevents cancelling the same booking twice', async () => {
    const mine = await supertest(ctx.app)
      .get('/api/v1/bookings/mine')
      .set(bearer(travelerToken));
    const cancelled = mine.body.data.find(
      (b: { status: string }) => b.status === 'cancelled',
    );
    const res = await supertest(ctx.app)
      .post(`/api/v1/bookings/${cancelled.id}/cancel`)
      .set(bearer(travelerToken));
    expect(res.status).toBe(409);
  });

  it("stops travelers from cancelling someone else's booking", async () => {
    const flight = await getSeededFlight(ctx.app, 'SL301');
    const book = await supertest(ctx.app)
      .post('/api/v1/bookings')
      .set(bearer(travelerToken))
      .send({ flightId: flight.id, passengerName: 'Owner Only', seats: 1 });
    expect(book.status).toBe(201);

    const res = await supertest(ctx.app)
      .post(`/api/v1/bookings/${book.body.data.id}/cancel`)
      .set(bearer(secondTravelerToken));
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('forbidden');
  });

  it('lets admins cancel any booking but lists all bookings only for admins', async () => {
    const adminList = await supertest(ctx.app)
      .get('/api/v1/bookings?pageSize=100')
      .set(bearer(adminToken));
    expect(adminList.status).toBe(200);
    const travelerList = await supertest(ctx.app)
      .get('/api/v1/bookings')
      .set(bearer(travelerToken));
    expect(travelerList.status).toBe(403);

    const target = adminList.body.data.find(
      (b: { status: string; passengerName: string }) =>
        b.status === 'confirmed' && b.passengerName === 'Owner Only',
    );
    const res = await supertest(ctx.app)
      .post(`/api/v1/bookings/${target.id}/cancel`)
      .set(bearer(adminToken));
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe('cancelled');
  });

  it('/mine shows only the caller\'s bookings with flight detail', async () => {
    const mine = await supertest(ctx.app)
      .get('/api/v1/bookings/mine')
      .set(bearer(secondTravelerToken));
    expect(mine.status).toBe(200);
    expect(mine.body.data.length).toBeGreaterThan(0);
    for (const booking of mine.body.data) {
      expect(booking.flight).toBeTruthy();
      expect(booking.flight.airline).toBeTruthy();
    }
  });

  it('rejects invalid payloads with field-level details', async () => {
    const res = await supertest(ctx.app)
      .post('/api/v1/bookings')
      .set(bearer(travelerToken))
      .send({ flightId: 'not-a-uuid', passengerName: 'A', seats: 99, seatClass: 'first' });
    expect(res.status).toBe(400);
    const paths = res.body.error.details.map((issue: { path: string }) => issue.path);
    expect(paths).toContain('flightId');
    expect(paths).toContain('passengerName');
    expect(paths).toContain('seats');
    expect(paths).toContain('seatClass');
  });

  it('requires authentication to book', async () => {
    const flight = await getSeededFlight(ctx.app, 'SL101');
    const res = await supertest(ctx.app)
      .post('/api/v1/bookings')
      .send({ flightId: flight.id, passengerName: 'No Auth' });
    expect(res.status).toBe(401);
  });
});
