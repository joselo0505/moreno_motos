import { NextResponse } from 'next/server';
import pool from '@/lib/db';

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };
}

export async function OPTIONS() {
  return NextResponse.json({}, { status: 200, headers: corsHeaders() });
}

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id: idReparacion } = await params;

  try {
    const body = await request.json();
    const { id_tecnico, actividades_ids = [], repuestos_seleccionados = [] } = body;

    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      let totalManoObra = 0;
      let totalRepuestos = 0;

      // Limpiamos registros previos por si se re-edita la orden
      await client.query('DELETE FROM reparacion_actividades WHERE id_reparacion = $1', [idReparacion]);
      await client.query('DELETE FROM reparacion_repuestos WHERE id_reparacion = $1', [idReparacion]);

      // 1. Insertar actividades y sumar mano de obra
      for (const idAct of actividades_ids) {
        const actRes = await client.query('SELECT precio_base FROM actividades WHERE id_actividad = $1', [idAct]);
        if (actRes.rows.length > 0) {
          const precioBase = parseFloat(actRes.rows[0].precio_base);
          totalManoObra += precioBase;

          await client.query(
            'INSERT INTO reparacion_actividades (id_reparacion, id_actividad, precio_cobrado) VALUES ($1, $2, $3)',
            [idReparacion, idAct, precioBase]
          );
        }
      }

      // 2. Insertar repuestos, sumar total y descontar stock
      for (const item of repuestos_seleccionados) {
        const repRes = await client.query('SELECT precio_venta FROM repuestos WHERE id_repuesto = $1', [item.id_repuesto]);
        if (repRes.rows.length > 0) {
          const precioUnitario = parseFloat(repRes.rows[0].precio_venta);
          totalRepuestos += precioUnitario * item.cantidad;

          await client.query(
            'INSERT INTO reparacion_repuestos (id_reparacion, id_repuesto, cantidad, precio_unitario) VALUES ($1, $2, $3, $4)',
            [idReparacion, item.id_repuesto, item.cantidad, precioUnitario]
          );

          await client.query(
            'UPDATE repuestos SET stock_actual = stock_actual - $1 WHERE id_repuesto = $2',
            [item.cantidad, item.id_repuesto]
          );
        }
      }

      const totalPagar = totalManoObra + totalRepuestos;

      // 3. Actualizar la tabla reparaciones con el técnico y los totales calculados
      // 3. Actualizar técnico, totales, cambiar estado a 'Finalizada' y registrar fecha/hora actual
      await client.query(
        `UPDATE reparaciones 
         SET id_tecnico = $1, 
             total_mano_obra = $2, 
             total_repuestos = $3, 
             total_pagar = $4, 
             estado = 'Finalizada',
             fecha_entrega = NOW()
         WHERE id_reparacion = $5`,
        [id_tecnico, totalManoObra, totalRepuestos, totalPagar, idReparacion]
      );
      await client.query('COMMIT');
      client.release();

      return NextResponse.json(
        { success: true, totalPagar }, 
        { status: 200, headers: corsHeaders() }
      );

    } catch (err) {
      await client.query('ROLLBACK');
      client.release();
      throw err;
    }

  } catch (error) {
    console.error("Error actualizando reparación:", error);
    return NextResponse.json(
      { success: false, error: "Error al actualizar la orden" }, 
      { status: 500, headers: corsHeaders() }
    );
  }
}