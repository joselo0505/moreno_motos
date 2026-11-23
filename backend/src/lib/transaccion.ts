import pool from '@/lib/db';
import type { PoolClient } from 'pg';

/**
 * Ejecuta un bloque de trabajo dentro de una transacción explícita.
 * Garantiza BEGIN/COMMIT/ROLLBACK y libera siempre la conexión (finally).
 */
export async function withTransaction<T>(
  work: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // Si BEGIN no llegó a ejecutarse, no hay nada que revertir.
    }
    throw err;
  } finally {
    client.release();
  }
}
