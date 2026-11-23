import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { requireAuth } from '@/lib/auth';

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };
}

export async function OPTIONS() {
  return NextResponse.json({}, { status: 200, headers: corsHeaders() });
}

export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  const { searchParams } = new URL(request.url);
  const termino = searchParams.get('busqueda') || '';

  try {
    const query = `
      SELECT 
        r.id_reparacion,
        r.fecha_ingreso,
        r.fecha_entrega,
        r.estado,
        r.diagnostico,
        r.observaciones,
        r.total_pagar,
        c.numero_documento,
        c.nombre AS cliente_nombre,
        c.apellido AS cliente_apellido,
        m.placa,
        m.marca,
        t.nombre AS tecnico_nombre,
        t.apellido AS tecnico_apellido
      FROM reparaciones r
      JOIN clientes c ON r.id_cliente = c.id_cliente
      JOIN motos m ON r.id_moto = m.id_moto
      LEFT JOIN tecnicos t ON r.id_tecnico = t.id_tecnico
      WHERE c.numero_documento ILIKE $1 OR m.placa ILIKE $1
      ORDER BY r.fecha_ingreso DESC;
    `;

    const { rows } = await pool.query(query, [`%${termino}%`]);

    return NextResponse.json({ success: true, data: rows }, { status: 200, headers: corsHeaders() });
  } catch (error) {
    console.error("Error al buscar historial:", error);
    return NextResponse.json({ success: false, error: "Error al consultar el historial" }, { status: 500, headers: corsHeaders() });
  }
}