// src/proxy.ts
import { NextRequest, NextResponse } from 'next/server';

const ORIGENES_PERMITIDOS = ['http://localhost:5173'];

export function proxy(req: NextRequest) {
  console.log('PROXY', req.method, req.nextUrl.pathname); // quítalo cuando funcione

  const origin = req.headers.get('origin') ?? '';

  const corsHeaders: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    Vary: 'Origin',
  };
  if (ORIGENES_PERMITIDOS.includes(origin)) {
    corsHeaders['Access-Control-Allow-Origin'] = origin;
  }

  if (req.method === 'OPTIONS') {
    return new NextResponse(null, { status: 204, headers: corsHeaders });
  }

  const res = NextResponse.next();
  Object.entries(corsHeaders).forEach(([k, v]) => res.headers.set(k, v));
  return res;
}

export const config = {
  matcher: '/api/:path*',
};