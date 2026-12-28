import { Router } from 'express';
import { Op } from 'sequelize';
import { z } from 'zod';
import type { AeroDeskModels } from '../models/index.js';
import { ApiError } from '../lib/errors.js';
import { validate, getValidated } from '../middleware/validate.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { idParamSchema, pageField, pageSizeField, buildPagination } from '../schemas/common.js';
import { airportCreateSchema, airportUpdateSchema } from '../schemas/reference.js';

const listQuerySchema = z.object({
  country: z.string().trim().min(2).max(80).optional(),
  page: pageField,
  pageSize: pageSizeField,
});

export function createAirportsRouter(models: AeroDeskModels): Router {
  const router = Router();

  router.get('/', validate({ query: listQuerySchema }), async (req, res) => {
    const query = getValidated<{ country?: string; page: number; pageSize: number }>(req, 'query');
    const offset = (query.page - 1) * query.pageSize;
    const { rows, count } = await models.Airport.findAndCountAll({
      where: query.country ? { country: { [Op.substring]: query.country } } : {},
      order: [['city', 'ASC']],
      limit: query.pageSize,
      offset,
    });
    res.json({ data: rows, pagination: buildPagination(query.page, query.pageSize, count) });
  });

  router.get('/:id', validate({ params: idParamSchema }), async (req, res) => {
    const { id } = getValidated<{ id: string }>(req, 'params');
    const airport = await models.Airport.findByPk(id, {
      include: [
        { model: models.Flight, as: 'departures' },
        { model: models.Flight, as: 'arrivals' },
      ],
    });
    if (!airport) {
      throw ApiError.notFound('Airport not found');
    }
    res.json({ data: airport });
  });

  router.post(
    '/',
    requireAuth,
    requireRole('admin'),
    validate({ body: airportCreateSchema }),
    async (req, res) => {
      const body = getValidated<{ code: string; name: string; city: string; country: string; timezone: string }>(req, 'body');
      const airport = await models.Airport.create(body);
      res.status(201).json({ data: airport });
    },
  );

  router.put(
    '/:id',
    requireAuth,
    requireRole('admin'),
    validate({ params: idParamSchema, body: airportUpdateSchema }),
    async (req, res) => {
      const { id } = getValidated<{ id: string }>(req, 'params');
      const body = getValidated<Record<string, unknown>>(req, 'body');
      const airport = await models.Airport.findByPk(id);
      if (!airport) {
        throw ApiError.notFound('Airport not found');
      }
      await airport.set(body).save();
      res.json({ data: airport });
    },
  );

  router.delete(
    '/:id',
    requireAuth,
    requireRole('admin'),
    validate({ params: idParamSchema }),
    async (req, res) => {
      const { id } = getValidated<{ id: string }>(req, 'params');
      const airport = await models.Airport.findByPk(id);
      if (!airport) {
        throw ApiError.notFound('Airport not found');
      }
      const flightCount = await models.Flight.count({
        where: {
          [Op.or]: [{ departureAirportId: id }, { arrivalAirportId: id }],
        },
      });
      if (flightCount > 0) {
        throw ApiError.conflict('Airport still has flights attached; remove them first', {
          flights: flightCount,
        });
      }
      await airport.destroy();
      res.status(204).end();
    },
  );

  return router;
}
