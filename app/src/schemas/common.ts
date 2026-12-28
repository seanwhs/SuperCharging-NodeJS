import { z } from 'zod';

/** Pagination query fields — spread into route-specific query schemas. */
export const pageField = z.coerce.number().int().min(1).default(1);
export const pageSizeField = z.coerce.number().int().min(1).max(100).default(20);

export const idParamSchema = z.object({
  id: z.string().uuid('id must be a UUID'),
});

export interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export function buildPagination(page: number, pageSize: number, total: number): Pagination {
  return {
    page,
    pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}
