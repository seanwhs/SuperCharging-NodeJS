import { z } from 'zod';

// -- Airlines ---------------------------------------------------------------

export const airlineCreateSchema = z.object({
  name: z.string().trim().min(2).max(120),
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2,3}$/, 'IATA-style airline code: 2-3 uppercase letters'),
  country: z.string().trim().min(2).max(80),
});

export const airlineUpdateSchema = airlineCreateSchema.partial();

// -- Airports ---------------------------------------------------------------

export const airportCreateSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, 'IATA airport code: exactly 3 uppercase letters'),
  name: z.string().trim().min(3).max(160),
  city: z.string().trim().min(2).max(120),
  country: z.string().trim().min(2).max(80),
  timezone: z.string().trim().min(3).max(64).default('UTC'),
});

export const airportUpdateSchema = airportCreateSchema.partial();

// -- Airplanes --------------------------------------------------------------

export const airplaneCreateSchema = z.object({
  modelNumber: z.string().trim().min(2).max(60),
  capacity: z.number().int().min(1).max(900),
  rangeKm: z.number().int().min(100).default(5000),
});

export const airplaneUpdateSchema = airplaneCreateSchema.partial();
