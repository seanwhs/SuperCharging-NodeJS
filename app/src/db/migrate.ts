import type { Sequelize } from 'sequelize';
import { logger } from '../lib/logger.js';
import type { Migration } from './migrations/index.js';
import { migration as m001 } from './migrations/001-create-reference-tables.js';
import { migration as m002 } from './migrations/002-create-flights.js';
import { migration as m003 } from './migrations/003-create-users.js';
import { migration as m004 } from './migrations/004-create-bookings.js';

/**
 * Migration registry. Migrations are plain TypeScript modules exporting
 * { name, up, down }, applied in list order and tracked in the
 * aerodesk_migrations table. Production teams often graduate to Umzug with
 * file-glob discovery; the mechanics you learn here are identical.
 */
const MIGRATIONS: Migration[] = [m001, m002, m003, m004];

export async function runMigrations(sequelize: Sequelize): Promise<void> {
  const qi = sequelize.getQueryInterface();
  const tables = (await qi.showAllTables()) as string[];

  if (!tables.includes('aerodesk_migrations')) {
    await qi.createTable('aerodesk_migrations', {
      name: { type: 'STRING(80)', primaryKey: true },
      appliedAt: { type: 'DATE', allowNull: false },
    });
  }

  const applied = new Set(
    ((await sequelize.query('SELECT name FROM aerodesk_migrations'))[0] as Array<{ name: string }>).map(
      (row) => row.name,
    ),
  );

  for (const migration of MIGRATIONS) {
    if (applied.has(migration.name)) continue;
    const startedAt = Date.now();
    await migration.up(qi);
    await sequelize.query('INSERT INTO aerodesk_migrations (name, appliedAt) VALUES ($name, $appliedAt)', {
      bind: { name: migration.name, appliedAt: new Date() },
    });
    logger.info({ migration: migration.name, durationMs: Date.now() - startedAt }, 'migration applied');
  }
}

/** Undo the most recent N applied migrations (used for teardown demos). */
export async function rollbackMigrations(sequelize: Sequelize, steps = 1): Promise<void> {
  const appliedRows = ((await sequelize.query('SELECT name FROM aerodesk_migrations ORDER BY rowid DESC'))[0]) as Array<{ name: string }>;
  const qi = sequelize.getQueryInterface();
  const byName = new Map(MIGRATIONS.map((m) => [m.name, m]));

  for (const row of appliedRows.slice(0, steps)) {
    const migration = byName.get(row.name);
    if (!migration) continue;
    await migration.down(qi);
    await sequelize.query('DELETE FROM aerodesk_migrations WHERE name = $name', { bind: { name: row.name } });
    logger.info({ migration: row.name }, 'migration rolled back');
  }
}
