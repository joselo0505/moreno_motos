import { NextResponse } from 'next/server';

/**
 * Cabeceras CORS reutilizables para las rutas consumidas desde el frontend.
 * Se mantiene el mismo patrón que ya usa el proyecto (Access-Control-Allow-Origin: '*').
 */
export function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };
}

/** Respuesta JSON de éxito con cabeceras CORS. */
export function jsonOk(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: corsHeaders() });
}

/** Respuesta JSON de error con cabeceras CORS y mensaje genérico. */
export function jsonError(error: string, status = 500) {
  return NextResponse.json({ success: false, error }, { status, headers: corsHeaders() });
}

/** Handler OPTIONS por defecto para las rutas consumidas desde el frontend. */
export function handleOptions() {
  return NextResponse.json({}, { status: 200, headers: corsHeaders() });
}
