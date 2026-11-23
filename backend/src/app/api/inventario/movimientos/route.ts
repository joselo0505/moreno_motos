import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { corsHeaders, jsonError } from '@/lib/http';
import { ROLES, requireAuth } from '@/lib/auth';
import { withTransaction } from '@/lib/transaccion';
import { registrarAuditoria } from '@/lib/auditoria';
import { validarStock, registrarMovimiento } from '@/lib/inventario';

export const dynamic = 'force-dynamic';

const TIPOS_VALIDOS = ['entrada', 'salida', 'ajuste'];

export async function OPTIONS() {
  return NextResponse.json({}, { status: 200, headers: corsHeaders() });
}

export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { rows } = await pool.query(
      `SELECT m.*, rep.nombre AS repuesto_nombre, rep.sku, u.usuario
       FROM movimientos_inventario m
       JOIN repuestos rep ON m.id_repuesto = rep.id_repuesto
       LEFT JOIN usuarios u ON m.id_usuario = u.id_usuario
       ORDER BY m.id_movimiento DESC`
    );
    return NextResponse.json({ success: true, data: rows }, { status: 200, headers: corsHeaders() });
  } catch (error) {
    console.error('Error al listar movimientos:', error);
    return jsonError('Error al listar movimientos', 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireAuth(request, [ROLES.ADMIN, ROLES.SUPERVISOR]);
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await request.json();
    const { id_repuesto, tipo, cantidad, motivo } = body;

    if (!id_repuesto || !tipo || cantidad == null) {
      return jsonError('id_repuesto, tipo y cantidad son obligatorios', 400);
    }
    if (!TIPOS_VALIDOS.includes(tipo)) {
      return jsonError('Tipo de movimiento no válido (entrada, salida, ajuste)', 400);
    }

    const cantidadNumerica = Number(cantidad);
    if (!Number.isInteger(cantidadNumerica)) {
      return jsonError('La cantidad debe ser un número entero', 400);
    }

    const resultado = await withTransaction(async (client) => {
      const { rows: repRows } = await client.query(
        'SELECT stock_actual FROM repuestos WHERE id_repuesto = $1',
        [id_repuesto]
      );
      if (repRows.length === 0) {
        throw new Error('REPUESTO_NO_EXISTE');
      }

      let delta = 0;
      if (tipo === 'salida') {
        if (cantidadNumerica <= 0) {
          throw new Error('CANTIDAD_INVALIDA');
        }
        // RN-007, RN-014: no permitir una salida mayor al stock.
        try {
          await validarStock(client, id_repuesto, cantidadNumerica);
        } catch {
          throw new Error('STOCK_INSUFICIENTE');
        }
        await client.query(
          'UPDATE repuestos SET stock_actual = stock_actual - $1 WHERE id_repuesto = $2',
          [cantidadNumerica, id_repuesto]
        );
        delta = cantidadNumerica;
      } else if (tipo === 'entrada') {
        if (cantidadNumerica <= 0) {
          throw new Error('CANTIDAD_INVALIDA');
        }
        await client.query(
          'UPDATE repuestos SET stock_actual = stock_actual + $1 WHERE id_repuesto = $2',
          [cantidadNumerica, id_repuesto]
        );
        delta = cantidadNumerica;
      } else {
        // ajuste: fija el stock a un valor absoluto (no negativo).
        if (cantidadNumerica < 0) {
          throw new Error('CANTIDAD_INVALIDA');
        }
        const stockActual = Number(repRows[0].stock_actual);
        delta = cantidadNumerica - stockActual;
        await client.query(
          'UPDATE repuestos SET stock_actual = $1 WHERE id_repuesto = $2',
          [cantidadNumerica, id_repuesto]
        );
      }

      await registrarMovimiento(client, {
        id_repuesto: id_repuesto,
        tipo,
        cantidad: delta,
        motivo: motivo ?? null,
        id_usuario: auth.id_usuario,
      });

      await registrarAuditoria(client, {
        id_usuario: auth.id_usuario,
        accion: 'MOVIMIENTO_INVENTARIO',
        entidad: 'movimientos_inventario',
        detalle: `${tipo} de ${delta} en repuesto ${id_repuesto}`,
      });

      const { rows: stockRows } = await client.query(
        'SELECT id_repuesto, nombre, stock_actual, stock_minimo FROM repuestos WHERE id_repuesto = $1',
        [id_repuesto]
      );

      return stockRows[0];
    });

    return NextResponse.json({ success: true, data: resultado }, { status: 201, headers: corsHeaders() });
  } catch (error: any) {
    if (error?.message === 'REPUESTO_NO_EXISTE') {
      return jsonError('El repuesto no existe', 404);
    }
    if (error?.message === 'CANTIDAD_INVALIDA') {
      return jsonError('Cantidad no válida para este tipo de movimiento', 400);
    }
    if (error?.message === 'STOCK_INSUFICIENTE') {
      return jsonError('Stock insuficiente para realizar la salida', 422);
    }
    console.error('Error al registrar movimiento:', error);
    return jsonError('Error al registrar movimiento', 500);
  }
}
