/**
 * Development helper: drop every AeroDesk table, re-run migrations from
 * scratch, and re-seed. Run with `npm run db:reset`.
 *
 * This script is intentionally destructive — it is for local development
 * and test fixtures only.
 */
import { createSequelize } from './sequelize.js';
import { runMigrations } from './migrate.js';
import { initModels } from '../models/index.js';
import { seedIfEmpty } from './seed.js';
import { logger } from '../lib/logger.js';

async function main(): Promise<void> {
  const sequelize = createSequelize();
  const qi = sequelize.getQueryInterface();
  const tables = (await qi.showAllTables()) as string[];
  for (const table of tables) {
    if (table === 'aerodesk_migrations') continue;
    await qi.dropTable(table);
  }
  if (tables.includes('aerodesk_migrations')) {
    await sequelize.query('DROP TABLE aerodesk_migrations');
  }
  logger.info({ dropped: tables.length }, 'existing tables dropped');

  await runMigrations(sequelize);
  const models = initModels(sequelize);
  await seedIfEmpty(models);
  await sequelize.close();
}

main().catch((err) => {
  logger.error({ err }, 'db reset failed');
  process.exit(1);
});
