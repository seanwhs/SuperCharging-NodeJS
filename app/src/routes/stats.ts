import { Router } from 'express';
import { QueryTypes } from 'sequelize';
import type { AeroDeskModels } from '../models/index.js';

interface TopRouteRow {
  from: string;
  to: string;
  toCity: string;
  bookings: number;
  seatsSold: number;
  revenueCents: number;
}

interface LoadFactorRow {
  flightNumber: string;
  departureTime: string;
  capacity: number;
  seatsSold: number;
}

/**
 * Read-only analytics. The two route queries use raw SQL through
 * sequelize.query with BIND PARAMETERS ($name) — never string interpolation,
 * which is how SQL injection happens.
 */
export function createStatsRouter(models: AeroDeskModels): Router {
  const router = Router();

  router.get('/overview', async (_req, res) => {
    const [
      airlines,
      airports,
      airplanes,
      flights,
      users,
      confirmedBookings,
      cancelledBookings,
    ] = await Promise.all([
      models.Airline.count(),
      models.Airport.count(),
      models.Airplane.count(),
      models.Flight.count(),
      models.User.count(),
      models.Booking.count({ where: { status: 'confirmed' } }),
      models.Booking.count({ where: { status: 'cancelled' } }),
    ]);

    const revenueCents =
      (await models.Booking.sum('totalPriceCents', { where: { status: 'confirmed' } })) ?? 0;
    const seatsSold =
      (await models.Booking.sum('seats', { where: { status: 'confirmed' } })) ?? 0;

    res.json({
      data: {
        airlines,
        airports,
        airplanes,
        flights,
        users,
        bookings: { confirmed: confirmedBookings, cancelled: cancelledBookings },
        revenueCents,
        seatsSold,
      },
    });
  });

  router.get('/top-routes', async (_req, res) => {
    const rows = await models.sequelize.query<TopRouteRow>(
      `SELECT dep.code AS "from",
              arr.code AS "to",
              arr.city AS "toCity",
              COUNT(*) AS "bookings",
              SUM(b.seats) AS "seatsSold",
              SUM(b.totalPriceCents) AS "revenueCents"
         FROM bookings b
         JOIN flights f ON f.id = b.flightId
         JOIN airports dep ON dep.id = f.departureAirportId
         JOIN airports arr ON arr.id = f.arrivalAirportId
        WHERE b.status = 'confirmed'
        GROUP BY dep.code, arr.code, arr.city
        ORDER BY "bookings" DESC
        LIMIT $limit`,
      { type: QueryTypes.SELECT, bind: { limit: 5 } },
    );
    res.json({ data: rows });
  });

  router.get('/load-factor', async (_req, res) => {
    const rows = await models.sequelize.query<LoadFactorRow>(
      `SELECT f.flightNumber,
              f.departureTime,
              ap.capacity,
              COALESCE(SUM(CASE WHEN b.status = 'confirmed' THEN b.seats ELSE 0 END), 0) AS "seatsSold"
         FROM flights f
         JOIN airplanes ap ON ap.id = f.airplaneId
         LEFT JOIN bookings b ON b.flightId = f.id
        GROUP BY f.id, f.flightNumber, f.departureTime, ap.capacity
        ORDER BY f.departureTime ASC
        LIMIT $limit`,
      { type: QueryTypes.SELECT, bind: { limit: 10 } },
    );

    const data = rows.map((row) => ({
      flightNumber: row.flightNumber,
      departureTime: row.departureTime,
      capacity: row.capacity,
      seatsSold: row.seatsSold,
      loadFactor: row.capacity > 0 ? Math.round((row.seatsSold / row.capacity) * 1000) / 1000 : 0,
    }));
    res.json({ data });
  });

  return router;
}
