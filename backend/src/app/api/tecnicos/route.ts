import { NextResponse } from 'next/server';
import pool from '@/lib/db';

export async function GET() {
  try {
    const { rows } = await pool.query('SELECT * FROM tecnicos ORDER BY nombre ASC');
    return NextResponse.json(rows, { status: 200 });
  } catch (error) {
    console.error("Error al obtener técnicos:", error);
    return NextResponse.json({ error: "Error al obtener técnicos" }, { status: 500 });
  }
}
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { numero_documento, nombre, apellido, telefono, especialidad } = body;

    const query = `
      INSERT INTO tecnicos (numero_documento, nombre, apellido, telefono)
      VALUES ($1, $2, $3, $4)
      RETURNING id_tecnico;
    `;

    const values = [numero_documento, nombre, apellido, telefono];
    const { rows } = await pool.query(query, values);

    return NextResponse.json({ success: true, id_tecnico: rows[0].id_tecnico }, { status: 201 });
  } catch (error: any) {
    console.error("Error al registrar técnico:", error);
    if (error.code === '23505') {
      return NextResponse.json({ success: false, error: "El número de documento ya está registrado." }, { status: 400 });
    }
    return NextResponse.json({ success: false, error: "Error interno al registrar el técnico." }, { status: 500 });
  }
}