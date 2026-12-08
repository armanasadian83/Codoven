import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PGlite } from '@electric-sql/pglite';
import { Pool } from 'pg';
import { resolve } from 'node:path';
import { mkdir } from 'node:fs/promises';
import { runMigrations } from './migrations';

export interface DatabaseExecutor {
  query<T = Record<string, unknown>>(
    sql: string,
    params?: unknown[],
  ): Promise<{ rows: T[] }>;
}

/** Full SQL scripts are reserved for trusted, versioned migrations. */
export interface DatabaseTransaction extends DatabaseExecutor {
  exec(sql: string): Promise<void>;
}

@Injectable()
export class DatabaseService
  implements DatabaseExecutor, OnModuleInit, OnModuleDestroy
{
  readonly kind: 'pglite' | 'postgres';
  private readonly databaseUrl = process.env.DATABASE_URL?.trim();
  private readonly dataDirectory = process.env.PGLITE_DATA_DIR?.trim();
  private pglite?: PGlite;
  private pool?: Pool;
  private initialization?: Promise<void>;
  private closed = false;

  constructor() {
    this.kind = this.databaseUrl ? 'postgres' : 'pglite';
  }

  async onModuleInit(): Promise<void> {
    await this.initialize();
    if (process.env.DB_AUTO_MIGRATE !== 'false') {
      await runMigrations(this);
    }
  }

  async query<T = Record<string, unknown>>(
    sql: string,
    params: unknown[] = [],
  ): Promise<{ rows: T[] }> {
    await this.initialize();
    if (this.pool) {
      const result = await this.pool.query(sql, params);
      return { rows: result.rows as T[] };
    }
    const result = await this.pglite!.query<T>(sql, params);
    return { rows: result.rows };
  }

  async transaction<T>(
    callback: (executor: DatabaseTransaction) => Promise<T>,
  ): Promise<T> {
    await this.initialize();
    if (this.pool) {
      const client = await this.pool.connect();
      try {
        await client.query('BEGIN');
        const result = await callback({
          query: async <Row = Record<string, unknown>>(
            sql: string,
            params: unknown[] = [],
          ) => {
            const result = await client.query(sql, params);
            return { rows: result.rows as Row[] };
          },
          exec: async (sql: string) => {
            await client.query(sql);
          },
        });
        await client.query('COMMIT');
        return result;
      } catch (error) {
        // Preserve the original failure even if a disconnected client cannot roll back.
        await client.query('ROLLBACK').catch(() => undefined);
        throw error;
      } finally {
        client.release();
      }
    }

    return this.pglite!.transaction(async (transaction) =>
      callback({
        query: async <Row = Record<string, unknown>>(
          sql: string,
          params: unknown[] = [],
        ) => {
          const result = await transaction.query<Row>(sql, params);
          return { rows: result.rows };
        },
        exec: async (sql: string) => {
          await transaction.exec(sql);
        },
      }),
    );
  }

  async onModuleDestroy(): Promise<void> {
    if (this.closed) return;
    this.closed = true;
    if (this.initialization) {
      await this.initialization.catch(() => undefined);
    }
    if (this.pool) await this.pool.end();
    if (this.pglite) await this.pglite.close();
  }

  private async initialize(): Promise<void> {
    if (this.closed) throw new Error('The database connection is closed.');
    if (!this.initialization) {
      this.initialization = this.connect();
    }
    await this.initialization;
  }

  private async connect(): Promise<void> {
    if (this.databaseUrl) {
      this.pool = new Pool({
        connectionString: this.databaseUrl,
        max: 10,
        connectionTimeoutMillis: 10_000,
        idleTimeoutMillis: 30_000,
      });
      await this.pool.query('SELECT 1');
      return;
    }
    if (this.dataDirectory === 'memory://') {
      this.pglite = new PGlite();
    } else {
      const directory = this.dataDirectory
        ? resolve(this.dataDirectory)
        : resolve(process.cwd(), 'data/pglite');
      await mkdir(directory, { recursive: true });
      this.pglite = new PGlite(directory);
    }
    await this.pglite.waitReady;
  }
}
