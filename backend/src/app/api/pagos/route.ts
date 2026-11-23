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

export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { rows } = await pool.query(
      `SELECT p.*, f.numero_factura, f.valor_total
       FROM pagos p
       JOIN facturas f ON p.id_factura = f.id_factura
       ORDER BY p.id_pago DESC`
    );
    return NextResponse.json({ success: true, data: rows }, { status: 200, headers: corsHeaders() });
  } catch (error) {
    console.error('Error al listar pagos:', error);
    return jsonError('Error al listar pagos', 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireAuth(request, [ROLES.CAJERO, ROLES.SUPERVISOR, ROLES.ADMIN]);
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await request.json();
    const { id_factura, monto, metodo_pago } = body;

    if (!id_factura || monto == null) {
      return jsonError('id_factura y monto son obligatorios', 400);
    }

    const montoNumerico = Number(monto);
    if (!Number.isFinite(montoNumerico) || montoNumerico <= 0) {
      return jsonError('El monto debe ser un número mayor que cero', 400);
    }

    const resultado = await withTransaction(async (client) => {
      const { rows: facturaRows } = await client.query(
        'SELECT id_factura, valor_total, estado_pago FROM facturas WHERE id_factura = $1',
        [id_factura]
      );
      if (facturaRows.length === 0) {
        throw new Error('FACTURA_NO_EXISTE');
      }

      const factura = facturaRows[0];
      const valorTotal = parseFloat(factura.valor_total);

      const { rows: sumaRows } = await client.query(
        'SELECT COALESCE(SUM(monto), 0) AS pagado FROM pagos WHERE id_factura = $1',
        [id_factura]
      );
      const pagado = parseFloat(sumaRows[0].pagado);
      const saldoPendiente = valorTotal - pagado;

      // RN-019: el pago no puede superar el saldo pendiente.
      if (montoNumerico > saldoPendiente) {
        const err: any = new Error('PAGO_SUPERA_SALDO');
        err.saldoPendiente = saldoPendiente;
        throw err;
      }

      const { rows: insertRows } = await client.query(
        `INSERT INTO pagos (id_factura, monto, metodo_pago) VALUES ($1, $2, $3) RETURNING *`,
        [id_factura, montoNumerico, metodo_pago ?? null]
      );

      const nuevoPagado = pagado + montoNumerico;
      const nuevoEstado =
        nuevoPagado >= valorTotal ? 'pagado' : nuevoPagado > 0 ? 'parcial' : 'pendiente';

      await client.query(
        'UPDATE facturas SET estado_pago = $1 WHERE id_factura = $2',
        [nuevoEstado, id_factura]
      );

      await registrarAuditoria(client, {
        id_usuario: auth.id_usuario,
        accion: 'REGISTRAR_PAGO',
        entidad: 'pagos',
        id_registro: insertRows[0].id_pago,
      });

      return {
        pago: insertRows[0],
        saldo_pendiente: valorTotal - nuevoPagado,
        estado_pago: nuevoEstado,
      };
    });

    return NextResponse.json({ success: true, data: resultado }, { status: 201, headers: corsHeaders() });
  } catch (error: any) {
    if (error?.message === 'FACTURA_NO_EXISTE') {
      return jsonError('La factura no existe', 404);
    }
    if (error?.message === 'PAGO_SUPERA_SALDO') {
      return NextResponse.json(
        {
          success: false,
          error: 'El monto supera el saldo pendiente de la factura',
          saldo_pendiente: error.saldoPendiente,
        },
        { status: 422, headers: corsHeaders() }
      );
    }
    console.error('Error al registrar pago:', error);
    return jsonError('Error al registrar pago', 500);
  }
}
