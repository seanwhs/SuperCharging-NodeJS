import { createSequelize } from './db/sequelize.js';
import { runMigrations } from './db/migrate.js';
import { initModels } from './models/index.js';
import { seedIfEmpty } from './db/seed.js';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';

async function main(): Promise<void> {
  const sequelize = createSequelize();
  await sequelize.authenticate();
  logger.info({ dialect: sequelize.getDialect() }, 'database connected');

  if (env.AUTO_MIGRATE) {
    await runMigrations(sequelize);
  }

  const models = initModels(sequelize);
  if (env.SEED_ON_BOOT) {
    await seedIfEmpty(models);
  }

  const app = createApp(models);
  const server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT, nodeEnv: env.NODE_ENV }, 'aerodesk-api listening');
  });

  let shuttingDown = false;
  const shutdown = async (signal: string): Promise<void> => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal }, 'graceful shutdown started');
    server.close(async () => {
      try {
        await sequelize.close();
        logger.info('shutdown complete');
        process.exit(0);
      } catch (err) {
        logger.error({ err }, 'error during shutdown');
        process.exit(1);
      }
    });
    // Force-exit if close hangs (e.g. a keep-alive client).
    setTimeout(() => {
      logger.warn('forced exit after shutdown timeout');
      process.exit(1);
    }, 10_000).unref();
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('unhandledRejection', (reason) => {
    logger.error({ err: reason }, 'unhandled rejection');
  });
}

main().catch((err) => {
  logger.error({ err }, 'fatal startup error');
  process.exit(1);
});
