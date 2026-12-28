import express, { type Express } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import type { AeroDeskModels } from './models/index.js';
import { requestContext } from './middleware/context.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFoundHandler } from './middleware/notFound.js';
import { createHealthRouter } from './routes/health.js';
import { createAuthRouter } from './routes/auth.js';
import { createAirlinesRouter } from './routes/airlines.js';
import { createAirportsRouter } from './routes/airports.js';
import { createAirplanesRouter } from './routes/airplanes.js';
import { createFlightsRouter } from './routes/flights.js';
import { createBookingsRouter } from './routes/bookings.js';
import { createStatsRouter } from './routes/stats.js';

/**
 * Application factory: build a fully wired Express app around a models
 * instance without binding a port. server.ts calls this once for real; the
 * test suite calls it per test file with an in-memory database.
 */
export function createApp(models: AeroDeskModels): Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(
    cors({
      origin:
        env.CORS_ORIGIN === '*'
          ? true
          : env.CORS_ORIGIN.split(',').map((origin) => origin.trim()),
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(requestContext);

  // Brute-force guard for credential endpoints. Global API limits belong on
  // your reverse proxy or gateway, not in the app.
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
      error: {
        code: 'rate_limited',
        message: 'Too many authentication attempts; try again in 15 minutes',
      },
    },
  });

  app.use('/api/v1/health', createHealthRouter());
  app.use('/api/v1/auth', authLimiter, createAuthRouter(models));
  app.use('/api/v1/airlines', createAirlinesRouter(models));
  app.use('/api/v1/airports', createAirportsRouter(models));
  app.use('/api/v1/airplanes', createAirplanesRouter(models));
  app.use('/api/v1/flights', createFlightsRouter(models));
  app.use('/api/v1/bookings', createBookingsRouter(models));
  app.use('/api/v1/stats', createStatsRouter(models));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
