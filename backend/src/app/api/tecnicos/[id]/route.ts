import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { ROLES, requireAuth } from '@/lib/auth';

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };
}

export async function OPTIONS() {
  return NextResponse.json({}, { status: 200, headers: corsHeaders() });
}

// EDITAR TÉCNICO
export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(request, [ROLES.ADMIN, ROLES.SUPERVISOR]);
  if (auth instanceof NextResponse) return auth;

  try {
    const { id} = await params;
    const body = await request.json();
    const { nombre, apellido, telefono } = body;

    const query = `
      UPDATE tecnicos 
      SET nombre = $1, apellido = $2, telefono = $3 
      WHERE id_tecnico = $4 
      RETURNING *;
    `;
    
    const { rows } = await pool.query(query, [nombre, apellido, telefono, id]);

    return NextResponse.json({ success: true, data: rows[0] }, { status: 200, headers: corsHeaders() });
  } catch (error) {
    console.error("Error al actualizar técnico:", error);
    return NextResponse.json({ success: false, error: "Error al actualizar" }, { status: 500, headers: corsHeaders() });
  }
}

// ELIMINAR TÉCNICO
export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAuth(request, [ROLES.ADMIN, ROLES.SUPERVISOR]);
  if (auth instanceof NextResponse) return auth;

  try {
    // 1. Extraemos el ID esperando la promesa
    const { id } = await params;

    const query = 'DELETE FROM tecnicos WHERE id_tecnico = $1 RETURNING *;';
    const { rowCount } = await pool.query(query, [id]);

    // 2. Si rowCount es 0, significa que el ID no existe en la base de datos
    if (rowCount === 0) {
      return NextResponse.json(
        { success: false, error: "Técnico no encontrado" }, 
        { status: 404, headers: corsHeaders() }
      );
    }

    return NextResponse.json(
      { success: true, message: "Técnico eliminado" }, 
      { status: 200, headers: corsHeaders() }
    );
  } catch (error: any) {
    console.error("Error al eliminar técnico:", error);
    
    // Error 23503: Violación de llave foránea (tiene reparaciones asignadas)
    if (error.code === '23503') {
      return NextResponse.json(
        { success: false, error: "No se puede eliminar: El técnico tiene reparaciones asignadas." }, 
        { status: 400, headers: corsHeaders() }
      );
    }

    return NextResponse.json(
      { success: false, error: "Error de servidor al eliminar" }, 
      { status: 500, headers: corsHeaders() }
    );
  }
}