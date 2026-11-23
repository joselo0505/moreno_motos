import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { corsHeaders, jsonError } from '@/lib/http';
import { ROLES, requireAuth } from '@/lib/auth';
import { withTransaction } from '@/lib/transaccion';
import { registrarAuditoria } from '@/lib/auditoria';
import { descontarStock, devolverStock } from '@/lib/inventario';

export async function OPTIONS() {
  return NextResponse.json({}, { status: 200, headers: corsHeaders() });
}

// Obtiene el detalle completo de una orden de trabajo.
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  const { id } = await params;

  try {
    const { rows } = await pool.query(
      `SELECT r.*, c.numero_documento, c.nombre AS cliente_nombre, c.apellido AS cliente_apellido,
              m.placa, m.marca,
              t.nombre AS tecnico_nombre, t.apellido AS tecnico_apellido
       FROM reparaciones r
       JOIN clientes c ON r.id_cliente = c.id_cliente
       JOIN motos m ON r.id_moto = m.id_moto
       LEFT JOIN tecnicos t ON r.id_tecnico = t.id_tecnico
       WHERE r.id_reparacion = $1`,
      [id]
    );

    if (rows.length === 0) {
      return jsonError('Orden no encontrada', 404);
    }

    const { rows: actividades } = await pool.query(
      `SELECT ra.*, a.nombre_actividad, a.descripcion
       FROM reparacion_actividades ra
       JOIN actividades a ON ra.id_actividad = a.id_actividad
       WHERE ra.id_reparacion = $1`,
      [id]
    );

    const { rows: repuestos } = await pool.query(
      `SELECT rr.*, rep.nombre, rep.sku
       FROM reparacion_repuestos rr
       JOIN repuestos rep ON rr.id_repuesto = rep.id_repuesto
       WHERE rr.id_reparacion = $1`,
      [id]
    );

    return NextResponse.json(
      { success: true, data: { ...rows[0], actividades, repuestos } },
      { status: 200, headers: corsHeaders() }
    );
  } catch (error) {
    console.error('Error al obtener la orden:', error);
    return jsonError('Error al obtener la orden', 500);
  }
}

// Actualiza (o re-edita) una orden: técnico, actividades y repuestos.
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(request, [ROLES.TECNICO, ROLES.SUPERVISOR, ROLES.ADMIN]);
  if (auth instanceof NextResponse) return auth;

  const { id } = await params;

  try {
    const body = await request.json();
    const { id_tecnico, actividades_ids = [], repuestos_seleccionados = [] } = body;

    if (!id_tecnico) {
      return jsonError('id_tecnico es obligatorio', 400);
    }

    const resultado = await withTransaction(async (client) => {
      const { rows: ordenRows } = await client.query(
        'SELECT id_reparacion FROM reparaciones WHERE id_reparacion = $1',
        [id]
      );
      if (ordenRows.length === 0) {
        throw new Error('ORDEN_NO_EXISTE');
      }

      // RN-013: el técnico asignado debe existir.
      const { rows: tecnicoRows } = await client.query(
        'SELECT id_tecnico FROM tecnicos WHERE id_tecnico = $1',
        [id_tecnico]
      );
      if (tecnicoRows.length === 0) {
        throw new Error('TECNICO_NO_EXISTE');
      }

      // RN-008: antes de borrar los repuestos previos, devolvemos su stock
      // para no descontar dos veces al re-editar la orden.
      const { rows: previos } = await client.query(
        'SELECT id_repuesto, cantidad FROM reparacion_repuestos WHERE id_reparacion = $1',
        [id]
      );
      for (const item of previos) {
        await devolverStock(client, item.id_repuesto, item.cantidad);
      }

      await client.query('DELETE FROM reparacion_actividades WHERE id_reparacion = $1', [id]);
      await client.query('DELETE FROM reparacion_repuestos WHERE id_reparacion = $1', [id]);

      // 1. Actividades y total de mano de obra.
      let totalManoObra = 0;
      for (const idAct of actividades_ids) {
        const { rows: actRows } = await client.query(
          'SELECT precio_base FROM actividades WHERE id_actividad = $1',
          [idAct]
        );
        if (actRows.length > 0) {
          const precioBase = parseFloat(actRows[0].precio_base);
          totalManoObra += precioBase;
          await client.query(
            'INSERT INTO reparacion_actividades (id_reparacion, id_actividad, precio_cobrado) VALUES ($1, $2, $3)',
            [id, idAct, precioBase]
          );
        }
      }

      // 2. Repuestos: validamos stock y descontamos una sola vez (RN-007, RN-008, RN-014).
      let totalRepuestos = 0;
      for (const item of repuestos_seleccionados) {
        const cantidad = Number(item.cantidad);
        if (!Number.isInteger(cantidad) || cantidad <= 0) {
          throw new Error('CANTIDAD_INVALIDA');
        }

        const { rows: repRows } = await client.query(
          'SELECT precio_venta FROM repuestos WHERE id_repuesto = $1',
          [item.id_repuesto]
        );
        if (repRows.length === 0) {
          throw new Error('REPUESTO_NO_EXISTE');
        }

        const precioUnitario = parseFloat(repRows[0].precio_venta);
        totalRepuestos += precioUnitario * cantidad;

        // Valida stock, descuenta y registra el movimiento de salida.
        await descontarStock(client, item.id_repuesto, cantidad, auth.id_usuario, 'Consumo en orden de trabajo');

        await client.query(
          'INSERT INTO reparacion_repuestos (id_reparacion, id_repuesto, cantidad, precio_unitario) VALUES ($1, $2, $3, $4)',
          [id, item.id_repuesto, cantidad, precioUnitario]
        );
      }

      const totalPagar = totalManoObra + totalRepuestos;

      // Estado unificado 'Finalizado' (RN-016 y sección 9.4 de .clinerules).
      await client.query(
        `UPDATE reparaciones
         SET id_tecnico = $1,
             total_mano_obra = $2,
             total_repuestos = $3,
             total_pagar = $4,
             estado = 'Finalizado',
             fecha_entrega = NOW()
         WHERE id_reparacion = $5`,
        [id_tecnico, totalManoObra, totalRepuestos, totalPagar, id]
      );

      await registrarAuditoria(client, {
        id_usuario: auth.id_usuario,
        accion: 'FINALIZAR_ORDEN',
        entidad: 'reparaciones',
        id_registro: id,
      });

      return { totalPagar };
    });

    return NextResponse.json({ success: true, ...resultado }, { status: 200, headers: corsHeaders() });
  } catch (error: any) {
    if (error?.message === 'ORDEN_NO_EXISTE') {
      return jsonError('La orden no existe', 404);
    }
    if (error?.message === 'TECNICO_NO_EXISTE') {
      return jsonError('El técnico asignado no existe', 404);
    }
    if (error?.message === 'REPUESTO_NO_EXISTE') {
      return jsonError('Uno de los repuestos no existe', 404);
    }
    if (error?.message === 'CANTIDAD_INVALIDA') {
      return jsonError('La cantidad de un repuesto debe ser un entero positivo', 400);
    }
    if (error?.message === 'STOCK_INSUFICIENTE') {
      return jsonError('Stock insuficiente para alguno de los repuestos', 422);
    }
    console.error('Error actualizando reparación:', error);
    return jsonError('Error al actualizar la orden', 500);
  }
}

