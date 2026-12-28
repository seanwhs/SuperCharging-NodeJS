import supertest from 'supertest';
import type { Express } from 'express';
import type { Sequelize } from 'sequelize';
import { createSequelize } from '../src/db/sequelize.js';
import { runMigrations } from '../src/db/migrate.js';
import { initModels, type AeroDeskModels } from '../src/models/index.js';
import { seedIfEmpty } from '../src/db/seed.js';
import { createApp } from '../src/app.js';

export const TEST_ADMIN = { email: 'admin@test.example', password: 'Test-Admin-2026' };
export const TEST_TRAVELER = { email: 'traveler@aerodesk.example', password: 'Traveler-Demo-2026' };

export interface TestContext {
  app: Express;
  models: AeroDeskModels;
  sequelize: Sequelize;
}

/**
 * Build a fully migrated, seeded app on a private in-memory sqlite database.
 * Deterministic teardown = just close the connection; nothing touches disk.
 */
export async function buildTestApp(): Promise<TestContext> {
  const sequelize = createSequelize({ storage: ':memory:' });
  await runMigrations(sequelize);
  const models = initModels(sequelize);
  await seedIfEmpty(models, {
    adminEmail: TEST_ADMIN.email,
    adminPassword: TEST_ADMIN.password,
  });
  const app = createApp(models);
  return { app, models, sequelize };
}

export async function closeTestApp(ctx: TestContext): Promise<void> {
  await ctx.sequelize.close();
}

export async function login(
  app: Express,
  credentials: { email: string; password: string },
): Promise<string> {
  const res = await supertest(app).post('/api/v1/auth/login').send(credentials);
  if (res.status !== 200) {
    throw new Error(`login failed (${res.status}): ${JSON.stringify(res.body)}`);
  }
  return res.body.token as string;
}

export function bearer(token: string): Record<string, string> {
  return { Authorization: `Bearer ${token}` };
}

export interface SeededFlight {
  id: string;
  flightNumber: string;
  priceCents: number;
  departureTime: string;
  capacity: number;
}

/** Pull one seeded flight (with its airplane capacity) from the public API. */
export async function getSeededFlight(app: Express, flightNumber: string): Promise<SeededFlight> {
  const res = await supertest(app).get('/api/v1/flights?pageSize=100');
  if (res.status !== 200) {
    throw new Error(`flight list failed (${res.status})`);
  }
  const flight = (res.body.data as Array<SeededFlight>).find((f) => f.flightNumber === flightNumber);
  if (!flight) {
    throw new Error(`seeded flight ${flightNumber} missing`);
  }
  return flight;
}
