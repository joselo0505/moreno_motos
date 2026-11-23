import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { requireAuth } from '@/lib/auth';

export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const query = `
      SELECT 
        r.id_reparacion,
        r.fecha_ingreso,
        r.estado,
        r.diagnostico,
        c.nombre AS cliente_nombre,
        c.apellido AS cliente_apellido,
        m.placa
      FROM reparaciones r
      JOIN clientes c ON r.id_cliente = c.id_cliente
      JOIN motos m ON r.id_moto = m.id_moto
      WHERE LOWER(r.estado) NOT IN ('finalizado', 'finalizada')
      ORDER BY r.fecha_ingreso DESC;
    `;
    
    const { rows } = await pool.query(query);
    return NextResponse.json({ success: true, data: rows }, { status: 200 });
  } catch (error) {
    console.error("Error al consultar reparaciones activas:", error);
    return NextResponse.json({ success: false, error: "Error al obtener las reparaciones" }, { status: 500 });
  }
}
