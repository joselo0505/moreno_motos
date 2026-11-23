import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { corsHeaders, jsonError } from '@/lib/http';
import { ROLES, hashPassword, requireAuth } from '@/lib/auth';
import { withTransaction } from '@/lib/transaccion';
import { registrarAuditoria } from '@/lib/auditoria';

export const dynamic = 'force-dynamic';

const ROLES_VALIDOS = Object.values(ROLES);

export async function OPTIONS() {
  return NextResponse.json({}, { status: 200, headers: corsHeaders() });
}

export async function GET(request: Request) {
  const auth = await requireAuth(request, [ROLES.ADMIN]);
  if (auth instanceof NextResponse) return auth;

  try {
    const { rows } = await pool.query(
      'SELECT id_usuario, usuario, nombre, rol, estado, fecha_creacion FROM usuarios ORDER BY id_usuario'
    );
    return NextResponse.json({ success: true, data: rows }, { status: 200, headers: corsHeaders() });
  } catch (error) {
    console.error('Error al listar usuarios:', error);
    return jsonError('Error al listar usuarios', 500);
  }
}

export async function POST(request: Request) {
  const auth = await requireAuth(request, [ROLES.ADMIN]);
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await request.json();
    const { usuario, nombre, password, rol } = body;

    const usuarioLimpio = typeof usuario === 'string' ? usuario.trim() : '';
    const nombreLimpio = typeof nombre === 'string' ? nombre.trim() : '';

    if (!usuarioLimpio || !nombreLimpio || !password || !rol) {
      return jsonError('usuario, nombre, password y rol son obligatorios', 400);
    }
    if (usuarioLimpio.length > 50) {
      return jsonError('El usuario no puede superar 50 caracteres', 400);
    }
    if (typeof password !== 'string' || password.length < 8) {
      return jsonError('La contraseña debe tener al menos 8 caracteres', 400);
    }
    if (!ROLES_VALIDOS.includes(rol)) {
      return jsonError('Rol no válido', 400);
    }

    const resultado = await withTransaction(async (client) => {
      const hash = hashPassword(password);
      const { rows } = await client.query(
        'INSERT INTO usuarios (usuario, nombre, password_hash, rol) VALUES ($1, $2, $3, $4) RETURNING id_usuario, usuario, nombre, rol, estado',
        [usuarioLimpio, nombreLimpio, hash, rol]
      );
      await registrarAuditoria(client, {
        id_usuario: auth.id_usuario,
        accion: 'CREAR_USUARIO',
        entidad: 'usuarios',
        id_registro: rows[0].id_usuario,
      });
      return rows[0];
    });

    return NextResponse.json({ success: true, data: resultado }, { status: 201, headers: corsHeaders() });
  } catch (error: any) {
    if (error?.code === '23505') {
      return jsonError('El nombre de usuario ya está registrado', 400);
    }
    console.error('Error al crear usuario:', error);
    return jsonError('Error al crear usuario', 500);
  }
}
