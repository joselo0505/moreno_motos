// Cliente HTTP del frontend. Todas las llamadas pasan por aquí para adjuntar
// el token, manejar 401/403 y normalizar los errores que devuelve el backend.

const API_BASE_URL = (import.meta as any).env.VITE_API_URL || 'http://localhost:3000';

const TOKEN_KEY = 'mm_token';
const ROL_KEY = 'mm_rol';
const NOMBRE_KEY = 'mm_nombre';
const USUARIO_KEY = 'mm_usuario';

export interface SesionAlmacenada {
  token: string;
  rol: string;
  nombre: string;
  usuario: string;
}

/** Error tipado que lanza apiFetch. `status` es el código HTTP. */
export class ApiError extends Error {
  status: number;
  constructor(mensaje: string, status: number) {
    super(mensaje);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function getRol(): string | null {
  return localStorage.getItem(ROL_KEY);
}

export function guardarSesion(sesion: SesionAlmacenada): void {
  localStorage.setItem(TOKEN_KEY, sesion.token);
  localStorage.setItem(ROL_KEY, sesion.rol);
  localStorage.setItem(NOMBRE_KEY, sesion.nombre);
  localStorage.setItem(USUARIO_KEY, sesion.usuario);
}

export function leerSesion(): SesionAlmacenada | null {
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return null;
  return {
    token,
    rol: localStorage.getItem(ROL_KEY) ?? '',
    nombre: localStorage.getItem(NOMBRE_KEY) ?? '',
    usuario: localStorage.getItem(USUARIO_KEY) ?? '',
  };
}

export function limpiarSesion(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ROL_KEY);
  localStorage.removeItem(NOMBRE_KEY);
  localStorage.removeItem(USUARIO_KEY);
}

// Evento que emite el cliente cuando el token expira; el SesionProvider lo
// escucha para volver a la pantalla de login.
export const EVENTO_SESION_EXPIRADA = 'mm:sesion-expirada';

/**
 * Envoltorio de fetch:
 * - Agrega la URL base y el header Authorization si hay sesión.
 * - 401 => limpia la sesión y dispara el evento de expiración.
 * - 403 => lanza "Sin permisos para esta acción".
 * - Si la respuesta trae `success: false`, lanza un error con el campo `error`.
 */
export async function apiFetch<T = unknown>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const respuesta = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });

  if (respuesta.status === 401) {
    limpiarSesion();
    window.dispatchEvent(new Event(EVENTO_SESION_EXPIRADA));
    throw new ApiError('Sesión expirada. Inicia sesión nuevamente.', 401);
  }

  if (respuesta.status === 403) {
    throw new ApiError('Sin permisos para esta acción', 403);
  }

  let data: unknown = null;
  try {
    data = await respuesta.json();
  } catch {
    data = null;
  }

  if (!respuesta.ok) {
    const mensaje =
      (data as any)?.error || (data as any)?.message || `Error ${respuesta.status}`;
    throw new ApiError(mensaje, respuesta.status);
  }

  // Algunas rutas devuelven arreglos crudos (repuestos, actividades).
  if (
    data &&
    typeof data === 'object' &&
    !Array.isArray(data) &&
    (data as any).success === false
  ) {
    throw new ApiError((data as any).error || 'Error desconocido', respuesta.status);
  }

  return data as T;
}
