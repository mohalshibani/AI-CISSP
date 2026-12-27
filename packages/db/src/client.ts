import pg from 'pg';
const { Pool } = pg;

export interface DatabaseConfig {
  connectionString?: string;
  maxConnections?: number;
}

let workspacePool: pg.Pool | null = null;
let intakePool: pg.Pool | null = null;

export function getWorkspacePool(config?: DatabaseConfig): pg.Pool {
  if (!workspacePool) {
    const connectionString =
      config?.connectionString ||
      process.env.DATABASE_URL ||
      'postgresql://app_runtime:secret@localhost:5432/identity_workspace';

    workspacePool = new Pool({
      connectionString,
      max: config?.maxConnections || 10,
      idleTimeoutMillis: 30000
    });
  }
  return workspacePool;
}

export function getIntakePool(config?: DatabaseConfig): pg.Pool {
  if (!intakePool) {
    const connectionString =
      config?.connectionString ||
      process.env.INTAKE_DATABASE_URL ||
      'postgresql://intake_runtime:secret@localhost:5432/identity_intake';

    intakePool = new Pool({
      connectionString,
      max: config?.maxConnections || 5,
      idleTimeoutMillis: 30000
    });
  }
  return intakePool;
}

export async function closePools(): Promise<void> {
  if (workspacePool) {
    await workspacePool.end();
    workspacePool = null;
  }
  if (intakePool) {
    await intakePool.end();
    intakePool = null;
  }
}
