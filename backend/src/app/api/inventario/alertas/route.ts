import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { corsHeaders, jsonError } from '@/lib/http';
import { ROLES, requireAuth } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return NextResponse.json({}, { status: 200, headers: corsHeaders() });
}

export async function GET(request: Request) {
  const auth = await requireAuth(request, [ROLES.ADMIN, ROLES.SUPERVISOR]);
  if (auth instanceof NextResponse) return auth;

  try {
    // RN-009: alerta cuando stock_actual <= stock_minimo.
    const { rows } = await pool.query(
      `SELECT id_repuesto, sku, nombre, stock_actual, stock_minimo,
              (stock_actual - stock_minimo) AS diferencia
       FROM repuestos
       WHERE stock_actual <= stock_minimo
       ORDER BY (stock_actual - stock_minimo) ASC`
    );
    return NextResponse.json({ success: true, data: rows }, { status: 200, headers: corsHeaders() });
  } catch (error) {
    console.error('Error al consultar alertas de inventario:', error);
    return jsonError('Error al consultar alertas de inventario', 500);
  }
}
