import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { DatabaseExecutor, DatabaseTransaction } from './database.service';

export interface MigrationDatabase extends DatabaseExecutor {
  transaction<T>(
    callback: (executor: DatabaseTransaction) => Promise<T>,
  ): Promise<T>;
}

/** Works from both src/database (development) and dist/database (compiled). */
export const migrationsDirectory = resolve(__dirname, '../../migrations');

export async function runMigrations(
  database: MigrationDatabase,
  directory = migrationsDirectory,
): Promise<void> {
  const filenames = (await readdir(directory))
    .filter((name) => /^\d+[\w-]*\.sql$/.test(name))
    .sort();
  if (filenames.length === 0) {
    throw new Error(`No SQL migrations found in ${directory}.`);
  }

  const migrations = await Promise.all(
    filenames.map(async (version) => {
      const sql = await readFile(resolve(directory, version), 'utf8');
      return {
        version,
        sql,
        checksum: createHash('sha256').update(sql).digest('hex'),
      };
    }),
  );

  await database.transaction(async (transaction) => {
    await transaction.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version TEXT PRIMARY KEY,
        checksum VARCHAR(64) NOT NULL,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);
    // Serialize migration checks and writes across PostgreSQL application instances.
    await transaction.query('LOCK TABLE schema_migrations IN EXCLUSIVE MODE');
    const applied = await transaction.query<{
      version: string;
      checksum: string;
    }>('SELECT version, checksum FROM schema_migrations');
    const checksums = new Map(
      applied.rows.map((migration) => [migration.version, migration.checksum]),
    );

    for (const migration of migrations) {
      const checksum = checksums.get(migration.version);
      if (checksum) {
        if (checksum !== migration.checksum) {
          throw new Error(
            `Applied migration ${migration.version} has changed. Add a new migration instead.`,
          );
        }
        continue;
      }
      await transaction.exec(migration.sql);
      await transaction.query(
        'INSERT INTO schema_migrations (version, checksum) VALUES ($1, $2)',
        [migration.version, migration.checksum],
      );
    }
  });
}
