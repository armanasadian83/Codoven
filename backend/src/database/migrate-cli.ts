import 'reflect-metadata';
import 'dotenv/config';
import { DatabaseService } from './database.service';
import { runMigrations } from './migrations';

async function main(): Promise<void> {
  const database = new DatabaseService();
  try {
    await runMigrations(database);
    console.log(`Database migrations complete (${database.kind}).`);
  } finally {
    await database.onModuleDestroy();
  }
}

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Database migration failed.');
  process.exitCode = 1;
});
