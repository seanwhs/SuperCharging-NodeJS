import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import type { Transaction } from 'sequelize';
import type { AeroDeskModels } from '../models/index.js';
import { SEAT_CLASS_MULTIPLIER } from '../models/index.js';
import { ApiError } from '../lib/errors.js';
import { validate, getValidated } from '../middleware/validate.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { idParamSchema, buildPagination } from '../schemas/common.js';
import {
  bookingCreateSchema,
  bookingListQuerySchema,
  type BookingCreateInput,
} from '../schemas/booking.js';

/** Generate a short unique booking reference, e.g. AD-4F9C21AB. */
async function generateBookingRef(models: AeroDeskModels, t: Transaction): Promise<string> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const candidate = `AD-${randomUUID().replaceAll('-', '').slice(0, 8).toUpperCase()}`;
    const clash = await models.Booking.findOne({ where: { bookingRef: candidate }, transaction: t });
    if (!clash) return candidate;
  }
  throw ApiError.conflict('Could not allocate a unique booking reference; retry');
}

export function createBookingsRouter(models: AeroDeskModels): Router {
  const router = Router();

  /**
   * Book seats on a flight. The capacity check and the insert run inside one
   * transaction so two simultaneous bookings cannot both slip through when
   * only one seat remains (the sqlite pool serializes writers; on PostgreSQL
   * the same pattern pairs with SELECT ... FOR UPDATE).
   */
  router.post('/', requireAuth, validate({ body: bookingCreateSchema }), async (req, res) => {
    const body = getValidated<BookingCreateInput>(req, 'body');
    const user = req.user!;

    const booking = await models.sequelize.transaction(async (t) => {
      const flight = await models.Flight.findByPk(body.flightId, {
        include: [{ model: models.Airplane, as: 'airplane' }],
        transaction: t,
      });
      if (!flight) {
        throw ApiError.notFound('Flight not found');
      }
      if (flight.status === 'cancelled') {
        throw ApiError.conflict('This flight has been cancelled');
      }
      if (flight.departureTime.getTime() < Date.now()) {
        throw ApiError.conflict('This flight has already departed');
      }

      const seatsTaken =
        (await models.Booking.sum('seats', {
          where: { flightId: flight.id, status: 'confirmed' },
          transaction: t,
        })) ?? 0;
      const capacity = flight.airplane?.capacity ?? 0;
      if (seatsTaken + body.seats > capacity) {
        throw ApiError.conflict(
          `Not enough seats on flight ${flight.flightNumber}: ${Math.max(0, capacity - seatsTaken)} remaining`,
          { capacity, seatsTaken, requested: body.seats },
        );
      }

      const unitPriceCents = Math.round(flight.priceCents * SEAT_CLASS_MULTIPLIER[body.seatClass]);
      const bookingRef = await generateBookingRef(models, t);

      return models.Booking.create(
        {
          bookingRef,
          userId: user.id,
          flightId: flight.id,
          passengerName: body.passengerName,
          seats: body.seats,
          seatClass: body.seatClass,
          totalPriceCents: unitPriceCents * body.seats,
        },
        { transaction: t },
      );
    });

    res.status(201).json({ data: booking });
  });

  /** Bookings belonging to the authenticated user. */
  router.get('/mine', requireAuth, async (req, res) => {
    const bookings = await models.Booking.findAll({
      where: { userId: req.user!.id },
      include: [
        {
          model: models.Flight,
          as: 'flight',
          include: [
            { model: models.Airline, as: 'airline' },
            { model: models.Airport, as: 'departureAirport' },
            { model: models.Airport, as: 'arrivalAirport' },
          ],
        },
      ],
      order: [['createdAt', 'DESC']],
    });
    res.json({ data: bookings });
  });

  /** Full booking list — admin only. */
  router.get(
    '/',
    requireAuth,
    requireRole('admin'),
    validate({ query: bookingListQuerySchema }),
    async (req, res) => {
      const query = getValidated<{ status?: 'confirmed' | 'cancelled'; page: number; pageSize: number }>(req, 'query');
      const offset = (query.page - 1) * query.pageSize;
      const { rows, count } = await models.Booking.findAndCountAll({
        where: query.status ? { status: query.status } : {},
        include: [
          { model: models.User, as: 'user' },
          { model: models.Flight, as: 'flight' },
        ],
        order: [['createdAt', 'DESC']],
        limit: query.pageSize,
        offset,
        distinct: true,
      });
      res.json({ data: rows, pagination: buildPagination(query.page, query.pageSize, count) });
    },
  );

  /** Cancel a booking — owner or admin. */
  router.post('/:id/cancel', requireAuth, validate({ params: idParamSchema }), async (req, res) => {
    const { id } = getValidated<{ id: string }>(req, 'params');
    const booking = await models.Booking.findByPk(id);
    if (!booking) {
      throw ApiError.notFound('Booking not found');
    }
    if (booking.userId !== req.user!.id && req.user!.role !== 'admin') {
      throw ApiError.forbidden('You can only cancel your own bookings');
    }
    if (booking.status !== 'confirmed') {
      throw ApiError.conflict('Only confirmed bookings can be cancelled');
    }
    booking.status = 'cancelled';
    await booking.save();
    res.json({ data: booking });
  });

  return router;
}
