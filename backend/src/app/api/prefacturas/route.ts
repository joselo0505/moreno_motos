import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { corsHeaders, jsonError } from '@/lib/http';
import { ROLES, requireAuth } from '@/lib/auth';
import { withTransaction } from '@/lib/transaccion';
import { registrarAuditoria } from '@/lib/auditoria';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return NextResponse.json({}, { status: 200, headers: corsHeaders() });
}

function generarNumeroPrefactura(): string {
  const fecha = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const aleatorio = Math.random().toString(16).slice(2, 6);
  return `PF-${fecha}-${aleatorio}`;
}

export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { rows } = await pool.query(
      `SELECT p.*, r.id_reparacion, c.nombre AS cliente_nombre, c.apellido AS cliente_apellido
       FROM prefacturas p
       JOIN reparaciones r ON p.id_reparacion = r.id_reparacion
       JOIN clientes c ON r.id_cliente = c.id_cliente
       ORDER BY p.id_prefactura DESC`
    );
    return NextResponse.json({ success: true, data: rows }, { status: 200, headers: corsHeaders() });
  } catch (error) {
    console.error('Error al listar prefacturas:', error);
    return jsonError('Error al listar prefacturas', 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireAuth(request, [ROLES.TECNICO, ROLES.SUPERVISOR, ROLES.ADMIN]);
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await request.json();
    const { id_reparacion } = body;

    if (!id_reparacion) {
      return jsonError('id_reparacion es obligatorio', 400);
    }

    const prefactura = await withTransaction(async (client) => {
      const { rows: ordenRows } = await client.query(
        'SELECT id_reparacion, total_mano_obra, total_repuestos, total_pagar FROM reparaciones WHERE id_reparacion = $1',
        [id_reparacion]
      );
      if (ordenRows.length === 0) {
        throw new Error('ORDEN_NO_EXISTE');
      }

      const existente = await client.query(
        'SELECT id_prefactura FROM prefacturas WHERE id_reparacion = $1 LIMIT 1',
        [id_reparacion]
      );
      if ((existente.rowCount ?? 0) > 0) {
        throw new Error('PREFACTURA_EXISTE');
      }

      const orden = ordenRows[0];
      // RN-018: el valor cuadra con los conceptos de la operación.
      const subtotal = parseFloat(orden.total_mano_obra) + parseFloat(orden.total_repuestos);
      const impuestos = 0; // Configuración de impuestos pendiente de definir
      const total = subtotal + impuestos;

      const numero = generarNumeroPrefactura();
      const { rows: insertRows } = await client.query(
        `INSERT INTO prefacturas (id_reparacion, numero_prefactura, subtotal, impuestos, total, estado)
         VALUES ($1, $2, $3, $4, $5, 'Pendiente')
         RETURNING *`,
        [id_reparacion, numero, subtotal, impuestos, total]
      );

      // RN-017: la prefactura incluye los servicios y repuestos de la operación.
      const { rows: actividades } = await client.query(
        `SELECT a.nombre_actividad, a.descripcion, ra.precio_cobrado
         FROM reparacion_actividades ra
         JOIN actividades a ON ra.id_actividad = a.id_actividad
         WHERE ra.id_reparacion = $1`,
        [id_reparacion]
      );

      const { rows: repuestos } = await client.query(
        `SELECT rep.nombre, rr.cantidad, rr.precio_unitario, rr.subtotal
         FROM reparacion_repuestos rr
         JOIN repuestos rep ON rr.id_repuesto = rep.id_repuesto
         WHERE rr.id_reparacion = $1`,
        [id_reparacion]
      );

      await registrarAuditoria(client, {
        id_usuario: auth.id_usuario,
        accion: 'CREAR_PREFACTURA',
        entidad: 'prefacturas',
        id_registro: insertRows[0].id_prefactura,
      });

      return { prefactura: insertRows[0], actividades, repuestos };
    });

    return NextResponse.json({ success: true, data: prefactura }, { status: 201, headers: corsHeaders() });
  } catch (error: any) {
    if (error?.message === 'ORDEN_NO_EXISTE') {
      return jsonError('La orden de trabajo no existe', 404);
    }
    if (error?.message === 'PREFACTURA_EXISTE') {
      return jsonError('Ya existe una prefactura para esta orden', 400);
    }
    console.error('Error al crear prefactura:', error);
    return jsonError('Error al crear prefactura', 500);
  }
}
