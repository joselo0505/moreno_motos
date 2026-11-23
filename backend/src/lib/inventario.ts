import type { PoolClient } from 'pg';

/** Valida que exista stock suficiente antes de descontar (RN-007, RN-014). */
export async function validarStock(
  client: PoolClient,
  idRepuesto: number,
  cantidad: number
): Promise<void> {
  const { rows } = await client.query(
    'SELECT stock_actual FROM repuestos WHERE id_repuesto = $1',
    [idRepuesto]
  );
  if (rows.length === 0) {
    throw new Error('REPUESTO_NO_EXISTE');
  }
  const stock = Number(rows[0].stock_actual);
  if (cantidad > stock) {
    throw new Error('STOCK_INSUFICIENTE');
  }
}

/** Registra un movimiento de inventario (RN-010). */
export async function registrarMovimiento(
  client: PoolClient,
  datos: {
    id_repuesto: number;
    tipo: 'entrada' | 'salida' | 'ajuste';
    cantidad: number;
    motivo?: string | null;
    id_usuario?: number | null;
  }
): Promise<void> {
  await client.query(
    `INSERT INTO movimientos_inventario (id_repuesto, tipo, cantidad, motivo, id_usuario)
     VALUES ($1, $2, $3, $4, $5)`,
    [datos.id_repuesto, datos.tipo, datos.cantidad, datos.motivo ?? null, datos.id_usuario ?? null]
  );
}

/**
 * Descuenta stock validando previamente que alcance y registra la salida.
 * Garantiza que el descuento se haga una sola vez por operación (RN-008).
 */
export async function descontarStock(
  client: PoolClient,
  idRepuesto: number,
  cantidad: number,
  idUsuario?: number | null,
  motivo?: string | null
): Promise<void> {
  await validarStock(client, idRepuesto, cantidad);
  await client.query(
    'UPDATE repuestos SET stock_actual = stock_actual - $1 WHERE id_repuesto = $2',
    [cantidad, idRepuesto]
  );
  await registrarMovimiento(client, {
    id_repuesto: idRepuesto,
    tipo: 'salida',
    cantidad,
    motivo: motivo ?? 'Consumo en orden de trabajo',
    id_usuario: idUsuario,
  });
}

/**
 * Devuelve stock al repuesto. Se usa al re-editar una orden, antes de borrar
 * los registros previos, para no descontar dos veces (RN-008).
 */
export async function devolverStock(
  client: PoolClient,
  idRepuesto: number,
  cantidad: number
): Promise<void> {
  await client.query(
    'UPDATE repuestos SET stock_actual = stock_actual + $1 WHERE id_repuesto = $2',
    [cantidad, idRepuesto]
  );
}
