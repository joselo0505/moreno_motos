import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
  apiFetch,
  guardarSesion,
  leerSesion,
  limpiarSesion,
  EVENTO_SESION_EXPIRADA,
} from '../api/client';

export interface Sesion {
  token: string | null;
  rol: string | null;
  nombre: string | null;
  usuario: string | null;
  login: (usuario: string, password: string) => Promise<void>;
  logout: () => void;
}

interface RespuestaLogin {
  success: boolean;
  token: string;
  usuario: { id_usuario: number; usuario: string; nombre: string; rol: string };
}

const SesionContext = createContext<Sesion | null>(null);

export function SesionProvider({ children }: { children: ReactNode }) {
  const [sesion, setSesion] = useState(leerSesion());

  useEffect(() => {
    const manejarExpiracion = () => setSesion(null);
    window.addEventListener(EVENTO_SESION_EXPIRADA, manejarExpiracion);
    return () => window.removeEventListener(EVENTO_SESION_EXPIRADA, manejarExpiracion);
  }, []);

  const login = useCallback(async (usuario: string, password: string) => {
    const data = await apiFetch<RespuestaLogin>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ usuario, password }),
    });
    guardarSesion({
      token: data.token,
      rol: data.usuario.rol,
      nombre: data.usuario.nombre,
      usuario: data.usuario.usuario,
    });
    setSesion({
      token: data.token,
      rol: data.usuario.rol,
      nombre: data.usuario.nombre,
      usuario: data.usuario.usuario,
    });
  }, []);

  const logout = useCallback(() => {
    limpiarSesion();
    setSesion(null);
  }, []);

  const valor = useMemo<Sesion>(
    () => ({
      token: sesion?.token ?? null,
      rol: sesion?.rol ?? null,
      nombre: sesion?.nombre ?? null,
      usuario: sesion?.usuario ?? null,
      login,
      logout,
    }),
    [sesion, login, logout]
  );

  return <SesionContext.Provider value={valor}>{children}</SesionContext.Provider>;
}

export function useSesion(): Sesion {
  const ctx = useContext(SesionContext);
  if (!ctx) {
    throw new Error('useSesion debe usarse dentro de SesionProvider');
  }
  return ctx;
}
