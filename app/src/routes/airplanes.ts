import { Router } from 'express';
import { Op } from 'sequelize';
import { z } from 'zod';
import type { AeroDeskModels } from '../models/index.js';
import { ApiError } from '../lib/errors.js';
import { validate, getValidated } from '../middleware/validate.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import { idParamSchema, pageField, pageSizeField, buildPagination } from '../schemas/common.js';
import { airplaneCreateSchema, airplaneUpdateSchema } from '../schemas/reference.js';

const listQuerySchema = z.object({
  minCapacity: z.coerce.number().int().min(1).optional(),
  page: pageField,
  pageSize: pageSizeField,
});

export function createAirplanesRouter(models: AeroDeskModels): Router {
  const router = Router();

  router.get('/', validate({ query: listQuerySchema }), async (req, res) => {
    const query = getValidated<{ minCapacity?: number; page: number; pageSize: number }>(req, 'query');
    const offset = (query.page - 1) * query.pageSize;
    const { rows, count } = await models.Airplane.findAndCountAll({
      where: query.minCapacity ? { capacity: { [Op.gte]: query.minCapacity } } : {},
      order: [['capacity', 'DESC']],
      limit: query.pageSize,
      offset,
    });
    res.json({ data: rows, pagination: buildPagination(query.page, query.pageSize, count) });
  });

  router.get('/:id', validate({ params: idParamSchema }), async (req, res) => {
    const { id } = getValidated<{ id: string }>(req, 'params');
    const airplane = await models.Airplane.findByPk(id, {
      include: [{ model: models.Flight, as: 'flights' }],
    });
    if (!airplane) {
      throw ApiError.notFound('Airplane not found');
    }
    res.json({ data: airplane });
  });

  router.post(
    '/',
    requireAuth,
    requireRole('admin'),
    validate({ body: airplaneCreateSchema }),
    async (req, res) => {
      const body = getValidated<{ modelNumber: string; capacity: number; rangeKm: number }>(req, 'body');
      const airplane = await models.Airplane.create(body);
      res.status(201).json({ data: airplane });
    },
  );

  router.put(
    '/:id',
    requireAuth,
    requireRole('admin'),
    validate({ params: idParamSchema, body: airplaneUpdateSchema }),
    async (req, res) => {
      const { id } = getValidated<{ id: string }>(req, 'params');
      const body = getValidated<Record<string, unknown>>(req, 'body');
      const airplane = await models.Airplane.findByPk(id);
      if (!airplane) {
        throw ApiError.notFound('Airplane not found');
      }
      await airplane.set(body).save();
      res.json({ data: airplane });
    },
  );

  router.delete(
    '/:id',
    requireAuth,
    requireRole('admin'),
    validate({ params: idParamSchema }),
    async (req, res) => {
      const { id } = getValidated<{ id: string }>(req, 'params');
      const airplane = await models.Airplane.findByPk(id);
      if (!airplane) {
        throw ApiError.notFound('Airplane not found');
      }
      const flightCount = await models.Flight.count({ where: { airplaneId: id } });
      if (flightCount > 0) {
        throw ApiError.conflict('Airplane still has flights attached; remove them first', {
          flights: flightCount,
        });
      }
      await airplane.destroy();
      res.status(204).end();
    },
  );

  return router;
}
