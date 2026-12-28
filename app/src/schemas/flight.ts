import { z } from 'zod';
import { pageField, pageSizeField } from './common.js';

const FLIGHT_STATUSES = ['scheduled', 'boarding', 'departed', 'landed', 'cancelled'] as const;

const uuid = z.string().uuid('must be a UUID');

const flightFields = z.object({
  flightNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2,3}\d{1,4}$/, 'format is 2-3 letters then 1-4 digits, e.g. SL201'),
  airlineId: uuid,
  departureAirportId: uuid,
  arrivalAirportId: uuid,
  airplaneId: uuid,
  departureTime: z.coerce.date(),
  arrivalTime: z.coerce.date(),
  priceCents: z
    .number()
    .int('price is stored as integer cents')
    .min(1000, 'minimum price is 1000 cents (S$10.00)'),
});

export const flightCreateSchema = flightFields
  .refine((f) => f.arrivalTime.getTime() > f.departureTime.getTime(), {
    message: 'arrivalTime must be after departureTime',
    path: ['arrivalTime'],
  })
  .refine((f) => f.departureAirportId !== f.arrivalAirportId, {
    message: 'departure and arrival airports must be different',
    path: ['arrivalAirportId'],
  });

export const flightUpdateSchema = flightFields.partial();

export const flightStatusSchema = z.object({
  status: z.enum(FLIGHT_STATUSES),
});

export const flightSearchSchema = z.object({
  from: z.string().trim().toUpperCase().length(3).optional(),
  to: z.string().trim().toUpperCase().length(3).optional(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'date must be YYYY-MM-DD (UTC day)')
    .optional(),
  airlineCode: z.string().trim().toUpperCase().min(2).max(3).optional(),
  minPriceCents: z.coerce.number().int().min(0).optional(),
  maxPriceCents: z.coerce.number().int().min(0).optional(),
  status: z.enum(FLIGHT_STATUSES).optional(),
  sort: z.enum(['departure', 'price_asc', 'price_desc']).default('departure'),
  page: pageField,
  pageSize: pageSizeField,
});

export type FlightSearchInput = z.infer<typeof flightSearchSchema>;
export type FlightCreateInput = z.infer<typeof flightCreateSchema>;
export type FlightUpdateInput = z.infer<typeof flightUpdateSchema>;
