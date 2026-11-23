import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { corsHeaders } from '@/lib/http';

/** Roles válidos según RN-023. */
export const ROLES = {
  TECNICO: 'Tecnico de taller',
  SUPERVISOR: 'Supervisor',
  ADMIN: 'Administrador',
  CAJERO: 'Cajero',
} as const;

export type Rol = (typeof ROLES)[keyof typeof ROLES];

/** Secreto para firmar tokens. Debe venir de la variable de entorno AUTH_SECRET. */
const SECRETO = process.env.AUTH_SECRET ?? 'cambiar-en-produccion';

/** Genera un hash de contraseña usando scrypt (Node nativo, sin dependencias nuevas). */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

/** Verifica una contraseña contra su hash almacenado (comparación en tiempo constante). */
export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const candidate = crypto.scryptSync(password, salt, 64).toString('hex');
  const a = Buffer.from(hash, 'hex');
  const b = Buffer.from(candidate, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** Firma un token (estructura header.payload.firma con HMAC-SHA256). */
export function signToken(payload: Record<string, unknown>): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const firma = crypto.createHmac('sha256', SECRETO).update(`${header}.${body}`).digest('base64url');
  return `${header}.${body}.${firma}`;
}

/** Verifica la firma y la expiración de un token. Devuelve el payload o null. */
export function verifyToken(token: string): Record<string, unknown> | null {
  const partes = token.split('.');
  if (partes.length !== 3) return null;

  const [header, body, firma] = partes;
  const esperada = crypto.createHmac('sha256', SECRETO).update(`${header}.${body}`).digest('base64url');

  const a = Buffer.from(firma);
  const b = Buffer.from(esperada);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;

  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as Record<string, unknown>;
    if (typeof payload.exp === 'number' && Date.now() >= payload.exp * 1000) return null;
    return payload;
  } catch {
    return null;
  }
}

/** Datos de la sesión que reciben las rutas protegidas. */
export interface UsuarioSesion {
  id_usuario: number;
  usuario: string;
  nombre: string;
  rol: string;
}

/**
 * Protege una ruta validando el token de la cabecera Authorization.
 * Si `rolesPermitidos` está vacío, cualquier usuario autenticado puede pasar.
 * Devuelve un NextResponse (401/403) cuando no se debe continuar.
 */
export async function requireAuth(
  request: Request,
  rolesPermitidos: string[] = []
): Promise<UsuarioSesion | NextResponse> {
  const authHeader = request.headers.get('authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return NextResponse.json(
      { success: false, error: 'No autorizado' },
      { status: 401, headers: corsHeaders() }
    );
  }

  const payload = verifyToken(authHeader.slice(7));
  if (!payload) {
    return NextResponse.json(
      { success: false, error: 'Token inválido o expirado' },
      { status: 401, headers: corsHeaders() }
    );
  }

  if (rolesPermitidos.length > 0 && !rolesPermitidos.includes(payload.rol as string)) {
    return NextResponse.json(
      { success: false, error: 'No tiene permisos para esta acción' },
      { status: 403, headers: corsHeaders() }
    );
  }

  return payload as unknown as UsuarioSesion;
}
