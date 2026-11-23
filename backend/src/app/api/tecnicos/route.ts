import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { ROLES, requireAuth } from '@/lib/auth';

export const dynamic = 'force-dynamic'; // Evita que Next.js guarde la lista en caché

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };
}

export async function OPTIONS() {
  return NextResponse.json({}, { status: 200, headers: corsHeaders() });
}


export async function POST(request: Request) {
  const auth = await requireAuth(request, [ROLES.ADMIN, ROLES.SUPERVISOR]);
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await request.json();
    const { numero_documento, nombre, apellido, telefono } = body;

    const query = `
      INSERT INTO tecnicos (numero_documento, nombre, apellido, telefono)
      VALUES ($1, $2, $3, $4)
      RETURNING id_tecnico;
    `;

    const values = [numero_documento, nombre, apellido, telefono];
    const { rows } = await pool.query(query, values);

    // Agregamos headers: corsHeaders() en el caso de éxito
    return NextResponse.json(
      { success: true, id_tecnico: rows[0].id_tecnico }, 
      { status: 201, headers: corsHeaders() }
    );
  } catch (error: any) {
    console.error("Error al registrar técnico:", error);
    
    // Agregamos headers: corsHeaders() en el error de documento duplicado
    if (error.code === '23505') {
      return NextResponse.json(
        { success: false, error: "El número de documento ya está registrado." }, 
        { status: 400, headers: corsHeaders() }
      );
    }
    
    // Agregamos headers: corsHeaders() en el error genérico
    return NextResponse.json(
      { success: false, error: "Error interno al registrar el técnico." }, 
      { status: 500, headers: corsHeaders() }
    );
  }
}

export async function GET(request: Request) {
  const auth = await requireAuth(request);
  if (auth instanceof NextResponse) return auth;

  try {
    const { rows } = await pool.query('SELECT * FROM tecnicos ORDER BY id_tecnico DESC');
    
    return NextResponse.json(
      { success: true, data: rows }, 
      { status: 200, headers: corsHeaders() }
    );
  } catch (error) {
    console.error("Error al obtener técnicos:", error);
    return NextResponse.json(
      { success: false, error: "Error al obtener técnicos" }, 
      { status: 500, headers: corsHeaders() }
    );
  }
}
