import type { Pool, PoolClient } from 'pg';

export interface TenantContextOptions {
  tenantId: string;
  principalId?: string;
}

/**
 * Executes a callback within a transaction-local tenant context.
 * Enforces PostgreSQL Row-Level Security (RLS) dynamically per request.
 *
 * Guaranteed cleanup: Even if the callback throws, ROLLBACK is called and
 * any connection context is cleared before returning the client to the pool.
 */
export async function withTenantTransaction<T>(
  pool: Pool,
  options: TenantContextOptions,
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // Set transaction-local tenant setting (true = local to current transaction)
    await client.query("SELECT set_config('app.current_tenant_id', $1, true)", [options.tenantId]);
    if (options.principalId) {
      await client.query("SELECT set_config('app.current_principal_id', $1, true)", [options.principalId]);
    }

    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // Ignore rollback errors if connection was severed
    }
    throw error;
  } finally {
    try {
      // Discard all session state before returning to pool (defense against pool contamination)
      await client.query('DISCARD TEMP; RESET ALL');
    } catch {
      // If discard fails, release with error destroys the client in the pool
      client.release(true);
      return;
    }
    client.release();
  }
}
