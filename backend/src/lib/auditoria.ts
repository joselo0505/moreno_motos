import type { PoolClient } from 'pg';

/**
 * Registra una acción en la tabla `auditoria` (trazabilidad, RN-025).
 * Debe invocarse dentro de la misma transacción que la operación auditada.
 */
export async function registrarAuditoria(
  client: PoolClient,
  datos: {
    id_usuario?: number | null;
    accion: string;
    entidad: string;
    id_registro?: string | number | null;
    detalle?: string | null;
  }
): Promise<void> {
  await client.query(
    `INSERT INTO auditoria (id_usuario, accion, entidad, id_registro, detalle)
     VALUES ($1, $2, $3, $4, $5)`,
    [
      datos.id_usuario ?? null,
      datos.accion,
      datos.entidad,
      datos.id_registro != null ? String(datos.id_registro) : null,
      datos.detalle ?? null,
    ]
  );
}
