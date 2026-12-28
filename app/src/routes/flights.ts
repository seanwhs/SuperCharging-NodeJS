import { Router } from 'express';
import { Op, type WhereOptions, type Includeable } from 'sequelize';
import type { AeroDeskModels } from '../models/index.js';
import { ApiError } from '../lib/errors.js';
import { validate, getValidated } from '../middleware/validate.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { idParamSchema } from '../schemas/common.js';
import {
  flightSearchSchema,
  flightCreateSchema,
  flightUpdateSchema,
  flightStatusSchema,
  type FlightSearchInput,
  type FlightCreateInput,
  type FlightUpdateInput,
} from '../schemas/flight.js';

export function createFlightsRouter(models: AeroDeskModels): Router {
  const router = Router();

  const baseInclude = (): Includeable[] => [
    { model: models.Airline, as: 'airline' },
    { model: models.Airport, as: 'departureAirport' },
    { model: models.Airport, as: 'arrivalAirport' },
    { model: models.Airplane, as: 'airplane' },
  ];

  /**
   * Public flight search: filter by route, UTC day, airline, and price band,
   * with stable pagination. Filtering on an associated model uses
   * `required: true` (INNER JOIN) so the constraint applies to the flight.
   */
  router.get('/', validate({ query: flightSearchSchema }), async (req, res) => {
    const q = getValidated<FlightSearchInput>(req, 'query');
    const offset = (q.page - 1) * q.pageSize;

    const where: WhereOptions<Record<string, unknown>> = {};
    if (q.status) where.status = q.status;
    if (q.minPriceCents !== undefined || q.maxPriceCents !== undefined) {
      where.priceCents = {
        ...(q.minPriceCents !== undefined ? { [Op.gte]: q.minPriceCents } : {}),
        ...(q.maxPriceCents !== undefined ? { [Op.lte]: q.maxPriceCents } : {}),
      };
    }
    if (q.date) {
      const start = new Date(`${q.date}T00:00:00.000Z`);
      const end = new Date(start);
      end.setUTCDate(end.getUTCDate() + 1);
      where.departureTime = { [Op.gte]: start, [Op.lt]: end };
    }

    const include: Includeable[] = baseInclude();
    if (q.from) {
      include.push({
        model: models.Airport,
        as: 'departureAirport',
        where: { code: q.from },
        required: true,
      });
    }
    if (q.to) {
      include.push({
        model: models.Airport,
        as: 'arrivalAirport',
        where: { code: q.to },
        required: true,
      });
    }
    if (q.airlineCode) {
      include.push({
        model: models.Airline,
        as: 'airline',
        where: { code: q.airlineCode },
        required: true,
      });
    }

    const order: Array<[string, 'ASC' | 'DESC']> =
      q.sort === 'price_asc'
        ? [['priceCents', 'ASC']]
        : q.sort === 'price_desc'
          ? [['priceCents', 'DESC']]
          : [['departureTime', 'ASC']];

    const { rows, count } = await models.Flight.findAndCountAll({
      where,
      include,
      order,
      limit: q.pageSize,
      offset,
      distinct: true,
    });

    res.json({
      data: rows,
      pagination: { page: q.page, pageSize: q.pageSize, total: count, totalPages: Math.max(1, Math.ceil(count / q.pageSize)) },
    });
  });

  router.get('/:id', validate({ params: idParamSchema }), async (req, res) => {
    const { id } = getValidated<{ id: string }>(req, 'params');
    const flight = await models.Flight.findByPk(id, { include: baseInclude() });
    if (!flight) {
      throw ApiError.notFound('Flight not found');
    }
    const confirmedSeats =
      (await models.Booking.sum('seats', {
        where: { flightId: id, status: 'confirmed' },
      })) ?? 0;
    res.json({ data: { ...flight.get({ plain: true }), confirmedSeats } });
  });

  router.post(
    '/',
    requireAuth,
    requireRole('admin'),
    validate({ body: flightCreateSchema }),
    async (req, res) => {
      const body = getValidated<FlightCreateInput>(req, 'body');

      const [airline, departureAirport, arrivalAirport, airplane] = await Promise.all([
        models.Airline.findByPk(body.airlineId),
        models.Airport.findByPk(body.departureAirportId),
        models.Airport.findByPk(body.arrivalAirportId),
        models.Airplane.findByPk(body.airplaneId),
      ]);
      const missing: string[] = [];
      if (!airline) missing.push('airlineId');
      if (!departureAirport) missing.push('departureAirportId');
      if (!arrivalAirport) missing.push('arrivalAirportId');
      if (!airplane) missing.push('airplaneId');
      if (missing.length > 0) {
        throw ApiError.badRequest('One or more referenced records do not exist', { missing });
      }

      const duplicate = await models.Flight.findOne({ where: { flightNumber: body.flightNumber } });
      if (duplicate) {
        throw ApiError.conflict(`Flight number ${body.flightNumber} already exists`);
      }

      const flight = await models.Flight.create(body);
      res.status(201).json({ data: flight });
    },
  );

  router.put(
    '/:id',
    requireAuth,
    requireRole('admin'),
    validate({ params: idParamSchema, body: flightUpdateSchema }),
    async (req, res) => {
      const { id } = getValidated<{ id: string }>(req, 'params');
      const body = getValidated<FlightUpdateInput>(req, 'body');
      const flight = await models.Flight.findByPk(id);
      if (!flight) {
        throw ApiError.notFound('Flight not found');
      }
      if (body.flightNumber && body.flightNumber !== flight.flightNumber) {
        const duplicate = await models.Flight.findOne({ where: { flightNumber: body.flightNumber } });
        if (duplicate) {
          throw ApiError.conflict(`Flight number ${body.flightNumber} already exists`);
        }
      }
      await flight.set(body).save();
      res.json({ data: flight });
    },
  );

  router.patch(
    '/:id/status',
    requireAuth,
    requireRole('admin'),
    validate({ params: idParamSchema, body: flightStatusSchema }),
    async (req, res) => {
      const { id } = getValidated<{ id: string }>(req, 'params');
      const { status } = getValidated<{ status: string }>(req, 'body');
      const flight = await models.Flight.findByPk(id);
      if (!flight) {
        throw ApiError.notFound('Flight not found');
      }
      if (flight.status === 'cancelled' && status !== 'cancelled') {
        throw ApiError.conflict('A cancelled flight cannot return to an active status');
      }
      flight.status = status as typeof flight.status;
      await flight.save();
      res.json({ data: flight });
    },
  );

  router.delete(
    '/:id',
    requireAuth,
    requireRole('admin'),
    validate({ params: idParamSchema }),
    async (req, res) => {
      const { id } = getValidated<{ id: string }>(req, 'params');
      const flight = await models.Flight.findByPk(id);
      if (!flight) {
        throw ApiError.notFound('Flight not found');
      }
      const confirmedBookings = await models.Booking.count({
        where: { flightId: id, status: 'confirmed' },
      });
      if (confirmedBookings > 0) {
        throw ApiError.conflict('Flight has confirmed bookings; cancel them first', {
          confirmedBookings,
        });
      }
      await flight.destroy();
      res.status(204).end();
    },
  );

  return router;
}
