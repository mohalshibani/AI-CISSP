import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Pool, PoolClient } from 'pg';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface MigrationResult {
  appliedCount: number;
  migrations: string[];
}

export async function runMigrations(pool: Pool, options?: { migrationsDir?: string }): Promise<MigrationResult> {
  const client: PoolClient = await pool.connect();
  const applied: string[] = [];

  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS _migrations (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) UNIQUE NOT NULL,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    const migrationsDir =
      options?.migrationsDir ||
      path.resolve(__dirname, '../migrations');

    if (!fs.existsSync(migrationsDir)) {
      throw new Error(`Migrations directory not found at: ${migrationsDir}`);
    }

    const files = fs
      .readdirSync(migrationsDir)
      .filter((file) => file.endsWith('.sql'))
      .sort();

    for (const file of files) {
      const alreadyApplied = await client.query(
        'SELECT 1 FROM _migrations WHERE name = $1',
        [file]
      );

      if (alreadyApplied.rowCount === 0) {
        const filePath = path.join(migrationsDir, file);
        const sql = fs.readFileSync(filePath, 'utf-8');

        await client.query('BEGIN');
        await client.query(sql);
        await client.query('INSERT INTO _migrations (name) VALUES ($1)', [file]);
        await client.query('COMMIT');

        applied.push(file);
      }
    }

    return { appliedCount: applied.length, migrations: applied };
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // Ignore
    }
    throw err;
  } finally {
    client.release();
  }
}
