import { z } from 'zod';
import { pageField, pageSizeField } from './common.js';

export const bookingCreateSchema = z.object({
  flightId: z.string().uuid('flightId must be a UUID'),
  passengerName: z.string().trim().min(2).max(120),
  seats: z.number().int().min(1).max(6).default(1),
  seatClass: z.enum(['economy', 'business']).default('economy'),
});

export const bookingListQuerySchema = z.object({
  status: z.enum(['confirmed', 'cancelled']).optional(),
  page: pageField,
  pageSize: pageSizeField,
});

export type BookingCreateInput = z.infer<typeof bookingCreateSchema>;
