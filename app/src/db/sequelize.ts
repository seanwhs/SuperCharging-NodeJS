import { Sequelize } from 'sequelize';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { env } from '../config/env.js';
import { logger } from '../lib/logger.js';

export interface SequelizeOverrides {
  storage?: string;
  url?: string;
  logging?: boolean | ((sql: string) => void);
}

const SUPPORTED_URL_SCHEMES =
  /^(postgres(ql)?:\/\/|mysql:\/\/|mariadb:\/\/|mssql:\/\/|db2:\/\/|sqlite:)/;

/**
 * Shells, IDEs, and hosting platforms sometimes export an unrelated
 * DATABASE_URL. Trusting it blindly hands Sequelize an unknown dialect
 * (e.g. a 'file:' scheme produces "The dialect file is not supported") and
 * crashes the app with a confusing error. Only honor URL schemes this code
 * actually supports; otherwise fall back to the local sqlite storage.
 */
function usableDatabaseUrl(url: string | undefined): string | undefined {
  if (!url) return undefined;
  if (!SUPPORTED_URL_SCHEMES.test(url)) {
    logger.warn(
      `Ignoring DATABASE_URL with unsupported '${url.split(':')[0]}:' scheme — falling back to sqlite at DB_STORAGE.`,
    );
    return undefined;
  }
  return url;
}

/**
 * Build the application's Sequelize instance.
 *
 * Precedence: explicit overrides (used by the test suite) > DATABASE_URL >
 * sqlite file at DB_STORAGE > sqlite in-memory.
 *
 * Swapping sqlite for PostgreSQL later is a configuration change only:
 * set DATABASE_URL=postgres://... and install the `pg` driver — the models,
 * migrations, and routes in this codebase stay untouched.
 */
export function createSequelize(overrides: SequelizeOverrides = {}): Sequelize {
  if (overrides.url) {
    return new Sequelize(overrides.url, {
      logging: overrides.logging ?? false,
    });
  }

  const databaseUrl = usableDatabaseUrl(env.DATABASE_URL);
  const storage = overrides.storage ?? (databaseUrl ? undefined : env.DB_STORAGE);

  if (databaseUrl && !overrides.storage) {
    return new Sequelize(databaseUrl, {
      logging: overrides.logging ?? false,
    });
  }

  if (storage && storage !== ':memory:') {
    mkdirSync(dirname(storage), { recursive: true });
    return new Sequelize({
      dialect: 'sqlite',
      storage,
      logging: overrides.logging ?? false,
    });
  }

  // In-memory sqlite. SQLite drivers can only serve one connection to an
  // in-memory database, so the pool is capped at 1 to avoid a second pool
  // connection opening a *different* empty database.
  return new Sequelize({
    dialect: 'sqlite',
    storage: ':memory:',
    logging: overrides.logging ?? false,
    pool: { max: 1, min: 0, idle: Infinity, acquire: 60000 },
  });
}
