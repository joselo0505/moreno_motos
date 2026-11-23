import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { corsHeaders, jsonError } from '@/lib/http';
import { ROLES, requireAuth } from '@/lib/auth';
import { withTransaction } from '@/lib/transaccion';
import { registrarAuditoria } from '@/lib/auditoria';
import { emitirFacturaAliaddo } from '@/lib/aliaddo';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return NextResponse.json({}, { status: 200, headers: corsHeaders() });
}

function generarNumeroFactura(): string {
  const fecha = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const aleatorio = Math.random().toString(16).slice(2, 6);
  return `FE-${fecha}-${aleatorio}`;
}

export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { rows } = await pool.query(
      `SELECT f.*, p.numero_prefactura, c.nombre AS cliente_nombre, c.apellido AS cliente_apellido
       FROM facturas f
       LEFT JOIN prefacturas p ON f.id_prefactura = p.id_prefactura
       LEFT JOIN reparaciones r ON f.id_reparacion = r.id_reparacion
       LEFT JOIN clientes c ON r.id_cliente = c.id_cliente
       ORDER BY f.id_factura DESC`
    );
    return NextResponse.json({ success: true, data: rows }, { status: 200, headers: corsHeaders() });
  } catch (error) {
    console.error('Error al listar facturas:', error);
    return jsonError('Error al listar facturas', 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireAuth(request, [ROLES.CAJERO, ROLES.SUPERVISOR, ROLES.ADMIN]);
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await request.json();
    const { id_prefactura } = body;

    if (!id_prefactura) {
      return jsonError('id_prefactura es obligatorio', 400);
    }

    const resultado = await withTransaction(async (client) => {
      const { rows: prefRows } = await client.query(
        'SELECT * FROM prefacturas WHERE id_prefactura = $1',
        [id_prefactura]
      );
      if (prefRows.length === 0) {
        throw new Error('PREFACTURA_NO_EXISTE');
      }
      const prefactura = prefRows[0];

      const existente = await client.query(
        'SELECT id_factura FROM facturas WHERE id_prefactura = $1 LIMIT 1',
        [id_prefactura]
      );
      if ((existente.rowCount ?? 0) > 0) {
        throw new Error('FACTURA_EXISTE');
      }

      const numero = generarNumeroFactura();
      const { rows: insertRows } = await client.query(
        `INSERT INTO facturas (id_prefactura, id_reparacion, numero_factura, valor_total, estado_emision, estado_pago)
         VALUES ($1, $2, $3, $4, 'Pendiente', 'Pendiente')
         RETURNING *`,
        [id_prefactura, prefactura.id_reparacion, numero, parseFloat(prefactura.total)]
      );
      const factura = insertRows[0];

      // Intentamos emitir en Aliaddo. Si la integración aún no está implementada,
      // dejamos la factura en estado 'Pendiente' y lo reportamos (RN-020, RN-021).
      let aliaddoPendiente = false;
      try {
        const resultadoAliaddo = await emitirFacturaAliaddo(factura);
        if (resultadoAliaddo.aceptada) {
          await client.query(
            `UPDATE facturas
             SET cufe = $1, estado_emision = 'Aceptada', fecha_emision = NOW(), respuesta_aliaddo = $2::jsonb
             WHERE id_factura = $3`,
            [resultadoAliaddo.cufe ?? null, JSON.stringify(resultadoAliaddo), factura.id_factura]
          );
        } else {
          await client.query(
            `UPDATE facturas SET estado_emision = 'Rechazada', respuesta_aliaddo = $1::jsonb WHERE id_factura = $2`,
            [JSON.stringify(resultadoAliaddo), factura.id_factura]
          );
        }
      } catch (err: any) {
        if (err?.message === 'ALIADDO_PENDIENTE') {
          aliaddoPendiente = true;
        } else {
          throw err;
        }
      }

      await registrarAuditoria(client, {
        id_usuario: auth.id_usuario,
        accion: 'EMITIR_FACTURA',
        entidad: 'facturas',
        id_registro: factura.id_factura,
      });

      const { rows: facturaRows } = await client.query(
        'SELECT * FROM facturas WHERE id_factura = $1',
        [factura.id_factura]
      );

      return { factura: facturaRows[0], aliaddo_pendiente: aliaddoPendiente };
    });

    return NextResponse.json({ success: true, data: resultado }, { status: 201, headers: corsHeaders() });
  } catch (error: any) {
    if (error?.message === 'PREFACTURA_NO_EXISTE') {
      return jsonError('La prefactura no existe', 404);
    }
    if (error?.message === 'FACTURA_EXISTE') {
      return jsonError('Ya existe una factura para esta prefactura', 400);
    }
    console.error('Error al emitir factura:', error);
    return jsonError('Error al emitir factura', 500);
  }
}
