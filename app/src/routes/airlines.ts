import { Router } from 'express';
import { z } from 'zod';
import type { AeroDeskModels } from '../models/index.js';
import { ApiError } from '../lib/errors.js';
import { validate, getValidated } from '../middleware/validate.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { idParamSchema, pageField, pageSizeField, buildPagination } from '../schemas/common.js';
import { airlineCreateSchema, airlineUpdateSchema } from '../schemas/reference.js';

const listQuerySchema = z.object({ page: pageField, pageSize: pageSizeField });

export function createAirlinesRouter(models: AeroDeskModels): Router {
  const router = Router();

  router.get('/', validate({ query: listQuerySchema }), async (req, res) => {
    const query = getValidated<{ page: number; pageSize: number }>(req, 'query');
    const offset = (query.page - 1) * query.pageSize;
    const { rows, count } = await models.Airline.findAndCountAll({
      order: [['name', 'ASC']],
      limit: query.pageSize,
      offset,
    });
    res.json({ data: rows, pagination: buildPagination(query.page, query.pageSize, count) });
  });

  router.get('/:id', validate({ params: idParamSchema }), async (req, res) => {
    const { id } = getValidated<{ id: string }>(req, 'params');
    const airline = await models.Airline.findByPk(id, {
      include: [{ model: models.Flight, as: 'flights' }],
    });
    if (!airline) {
      throw ApiError.notFound('Airline not found');
    }
    res.json({ data: airline });
  });

  router.post(
    '/',
    requireAuth,
    requireRole('admin'),
    validate({ body: airlineCreateSchema }),
    async (req, res) => {
      const body = getValidated<{ name: string; code: string; country: string }>(req, 'body');
      const airline = await models.Airline.create(body);
      res.status(201).json({ data: airline });
    },
  );

  router.put(
    '/:id',
    requireAuth,
    requireRole('admin'),
    validate({ params: idParamSchema, body: airlineUpdateSchema }),
    async (req, res) => {
      const { id } = getValidated<{ id: string }>(req, 'params');
      const body = getValidated<{ name?: string; code?: string; country?: string }>(req, 'body');
      const airline = await models.Airline.findByPk(id);
      if (!airline) {
        throw ApiError.notFound('Airline not found');
      }
      await airline.set(body).save();
      res.json({ data: airline });
    },
  );

  router.delete(
    '/:id',
    requireAuth,
    requireRole('admin'),
    validate({ params: idParamSchema }),
    async (req, res) => {
      const { id } = getValidated<{ id: string }>(req, 'params');
      const airline = await models.Airline.findByPk(id);
      if (!airline) {
        throw ApiError.notFound('Airline not found');
      }
      const flightCount = await models.Flight.count({ where: { airlineId: id } });
      if (flightCount > 0) {
        throw ApiError.conflict('Airline still has flights attached; remove them first', {
          flights: flightCount,
        });
      }
      await airline.destroy();
      res.status(204).end();
    },
  );

  return router;
}
