import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { corsHeaders, jsonError } from '@/lib/http';
import { signToken, verifyPassword } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function OPTIONS() {
  return NextResponse.json({}, { status: 200, headers: corsHeaders() });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { usuario, password } = body;

    if (!usuario || !password) {
      return jsonError('usuario y password son obligatorios', 400);
    }

    const { rows } = await pool.query(
      'SELECT id_usuario, usuario, nombre, rol, estado, password_hash FROM usuarios WHERE usuario = $1',
      [usuario]
    );

    if (rows.length === 0 || !rows[0].estado) {
      return jsonError('Credenciales inválidas', 401);
    }

    const usuarioBD = rows[0];
    if (!verifyPassword(password, usuarioBD.password_hash)) {
      return jsonError('Credenciales inválidas', 401);
    }

    const token = signToken({
      id_usuario: usuarioBD.id_usuario,
      usuario: usuarioBD.usuario,
      nombre: usuarioBD.nombre,
      rol: usuarioBD.rol,
      exp: Math.floor(Date.now() / 1000) + 8 * 60 * 60, // 8 horas
    });

    return NextResponse.json(
      {
        success: true,
        token,
        usuario: {
          id_usuario: usuarioBD.id_usuario,
          usuario: usuarioBD.usuario,
          nombre: usuarioBD.nombre,
          rol: usuarioBD.rol,
        },
      },
      { status: 200, headers: corsHeaders() }
    );
  } catch (error) {
    console.error('Error en login:', error);
    return jsonError('Error interno al iniciar sesión', 500);
  }
}
