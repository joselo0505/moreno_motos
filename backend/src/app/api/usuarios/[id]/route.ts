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

// Editar usuario (nombre, rol, usuario, password opcional) y activar/desactivar (estado).
export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(request, [ROLES.ADMIN]);
  if (auth instanceof NextResponse) return auth;

  const { id } = await params;

  try {
    const body = await request.json();
    const { usuario, nombre, password, rol, estado } = body;

    if (nombre !== undefined && !nombre.trim()) {
      return jsonError('El nombre no puede estar vacío', 400);
    }
    if (password !== undefined && password !== '' && password.length < 8) {
      return jsonError('La contraseña debe tener al menos 8 caracteres', 400);
    }
    if (rol !== undefined && !ROLES_VALIDOS.includes(rol)) {
      return jsonError('Rol no válido', 400);
    }
    if (usuario !== undefined && (!usuario.trim() || usuario.trim().length > 50)) {
      return jsonError('El usuario debe tener entre 1 y 50 caracteres', 400);
    }

    const resultado = await withTransaction(async (client) => {
      const { rows: existente } = await client.query(
        'SELECT id_usuario FROM usuarios WHERE id_usuario = $1',
        [id]
      );
      if (existente.length === 0) {
        throw new Error('USUARIO_NO_EXISTE');
      }

      const sets: string[] = [];
      const valores: unknown[] = [];
      if (usuario !== undefined) {
        sets.push(`usuario = $${valores.length + 1}`);
        valores.push(usuario.trim());
      }
      if (nombre !== undefined) {
        sets.push(`nombre = $${valores.length + 1}`);
        valores.push(nombre.trim());
      }
      if (rol !== undefined) {
        sets.push(`rol = $${valores.length + 1}`);
        valores.push(rol);
      }
      if (estado !== undefined) {
        sets.push(`estado = $${valores.length + 1}`);
        valores.push(Boolean(estado));
      }
      if (password) {
        sets.push(`password_hash = $${valores.length + 1}`);
        valores.push(hashPassword(password));
      }

      if (sets.length === 0) {
        throw new Error('SIN_CAMBIOS');
      }

      valores.push(id);
      const { rows } = await client.query(
        `UPDATE usuarios SET ${sets.join(', ')} WHERE id_usuario = $${valores.length} RETURNING id_usuario, usuario, nombre, rol, estado`,
        valores
      );

      await registrarAuditoria(client, {
        id_usuario: auth.id_usuario,
        accion: 'EDITAR_USUARIO',
        entidad: 'usuarios',
        id_registro: id,
      });

      return rows[0];
    });

    return NextResponse.json({ success: true, data: resultado }, { status: 200, headers: corsHeaders() });
  } catch (error: any) {
    if (error?.message === 'USUARIO_NO_EXISTE') {
      return jsonError('El usuario no existe', 404);
    }
    if (error?.message === 'SIN_CAMBIOS') {
      return jsonError('No hay cambios para aplicar', 400);
    }
    if (error?.code === '23505') {
      return jsonError('El nombre de usuario ya está registrado', 400);
    }
    console.error('Error al editar usuario:', error);
    return jsonError('Error al editar usuario', 500);
  }
}

// Eliminar usuario (valida integridad referencial si tiene registros asociados).
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(request, [ROLES.ADMIN]);
  if (auth instanceof NextResponse) return auth;

  const { id } = await params;

  try {
    await withTransaction(async (client) => {
      const { rows: existente } = await client.query(
        'SELECT id_usuario FROM usuarios WHERE id_usuario = $1',
        [id]
      );
      if (existente.length === 0) {
        throw new Error('USUARIO_NO_EXISTE');
      }

      if (Number(id) === auth.id_usuario) {
        throw new Error('NO_BORRARSE');
      }

      // Integridad referencial: auditoria y movimientos referencian usuarios.
      const refAuditoria = await client.query('SELECT 1 FROM auditoria WHERE id_usuario = $1 LIMIT 1', [id]);
      const refMovimientos = await client.query('SELECT 1 FROM movimientos_inventario WHERE id_usuario = $1 LIMIT 1', [id]);
      if ((refAuditoria.rowCount ?? 0) > 0 || (refMovimientos.rowCount ?? 0) > 0) {
        throw new Error('TIENE_REGISTROS');
      }

      await client.query('DELETE FROM usuarios WHERE id_usuario = $1', [id]);
      await registrarAuditoria(client, {
        id_usuario: auth.id_usuario,
        accion: 'ELIMINAR_USUARIO',
        entidad: 'usuarios',
        id_registro: id,
      });
    });

    return NextResponse.json({ success: true, message: 'Usuario eliminado' }, { status: 200, headers: corsHeaders() });
  } catch (error: any) {
    if (error?.message === 'USUARIO_NO_EXISTE') {
      return jsonError('El usuario no existe', 404);
    }
    if (error?.message === 'NO_BORRARSE') {
      return jsonError('No puedes eliminar tu propio usuario', 400);
    }
    if (error?.message === 'TIENE_REGISTROS') {
      return jsonError('No se puede eliminar: el usuario tiene registros asociados', 409);
    }
    console.error('Error al eliminar usuario:', error);
    return jsonError('Error al eliminar usuario', 500);
  }
}
