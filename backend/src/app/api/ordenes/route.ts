import { NextResponse } from 'next/server';
import pool from '@/lib/db';
import { ROLES, requireAuth } from '@/lib/auth';

export async function GET(request: Request) {
  const auth = await requireAuth(request, [ROLES.ADMIN]);
  if (auth instanceof NextResponse) return auth;

try {
    const client = await pool.connect();
    
    await client.query(`
    -- 1. Tabla: Clientes
CREATE TABLE IF NOT EXISTS clientes (
    id_cliente SERIAL PRIMARY KEY,
    tipo_documento VARCHAR(10) NOT NULL,
    numero_documento VARCHAR(20) NOT NULL UNIQUE,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    telefono VARCHAR(20),
    email VARCHAR(100),
    direccion VARCHAR(150),
    fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Tabla: Motos
CREATE TABLE IF NOT EXISTS motos (
    id_moto SERIAL PRIMARY KEY,
    id_cliente INT NOT NULL REFERENCES clientes(id_cliente) ON DELETE CASCADE,
    placa VARCHAR(10) NOT NULL UNIQUE,
    marca VARCHAR(50) NOT NULL,
    fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Tabla: Técnicos
CREATE TABLE IF NOT EXISTS tecnicos (
    id_tecnico SERIAL PRIMARY KEY,
    numero_documento VARCHAR(20) NOT NULL UNIQUE,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    telefono VARCHAR(20),
    especialidad VARCHAR(100),
    estado BOOLEAN DEFAULT TRUE
);

-- 4. Tabla: Actividades (Servicios / Mano de Obra)
CREATE TABLE IF NOT EXISTS actividades (
    id_actividad SERIAL PRIMARY KEY,
    nombre_actividad VARCHAR(150) NOT NULL,
    descripcion TEXT,
    precio_base NUMERIC(10,2) DEFAULT 0.00
);

-- 5. Tabla: Repuestos (Inventario)
CREATE TABLE IF NOT EXISTS repuestos (
    id_repuesto SERIAL PRIMARY KEY,
    codigo_oem VARCHAR(50),
    sku VARCHAR(50) NOT NULL UNIQUE,
    nombre VARCHAR(150) NOT NULL,
    precio_venta NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    stock_actual INT NOT NULL DEFAULT 0
);

-- 6. Tabla Principal: Reparaciones (Orden de Servicio)
CREATE TABLE IF NOT EXISTS reparaciones (
    id_reparacion SERIAL PRIMARY KEY,
    id_cliente INT NOT NULL REFERENCES clientes(id_cliente),
    id_moto INT NOT NULL REFERENCES motos(id_moto),
    id_tecnico INT NOT NULL REFERENCES tecnicos(id_tecnico),
    kilometraje INT,
    fecha_ingreso TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    fecha_entrega TIMESTAMP,
    diagnostico TEXT,
    observaciones TEXT,
    estado VARCHAR(30) DEFAULT 'Pendiente',
    total_mano_obra NUMERIC(10,2) DEFAULT 0.00,
    total_repuestos NUMERIC(10,2) DEFAULT 0.00,
    total_pagar NUMERIC(10,2) DEFAULT 0.00
);

-- 7. Tabla Intermedia: Reparación - Actividades (Múltiples Trabajos)
CREATE TABLE IF NOT EXISTS reparacion_actividades (
    id_reparacion_actividad SERIAL PRIMARY KEY,
    id_reparacion INT NOT NULL REFERENCES reparaciones(id_reparacion) ON DELETE CASCADE,
    id_actividad INT NOT NULL REFERENCES actividades(id_actividad),
    precio_cobrado NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    observaciones TEXT
);

-- 8. Tabla Intermedia: Reparación - Repuestos (Múltiples Piezas)
CREATE TABLE IF NOT EXISTS reparacion_repuestos (
    id_reparacion_repuesto SERIAL PRIMARY KEY,
    id_reparacion INT NOT NULL REFERENCES reparaciones(id_reparacion) ON DELETE CASCADE,
    id_repuesto INT NOT NULL REFERENCES repuestos(id_repuesto),
    cantidad INT NOT NULL DEFAULT 1,
    precio_unitario NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    subtotal NUMERIC(10,2) GENERATED ALWAYS AS (cantidad * precio_unitario) STORED
);
    `);
    
    client.release();
    return NextResponse.json({ message: "Tablas creadas exitosamente" }, { status: 200 });
    } catch (error) {
    console.error("Error al inicializar la BD:", error);
    return NextResponse.json({ error: "Error al crear las tablas" }, { status: 500 });
    }
}

function corsHeaders() {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  };

}

export async function POST(request: Request) {
  const auth = await requireAuth(request, [ROLES.TECNICO, ROLES.SUPERVISOR, ROLES.ADMIN]);
  if (auth instanceof NextResponse) return auth;

  try {
    const body = await request.json();
    const { cliente, moto, reparacion } = body;

    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      // 1. Cliente (Verificar o insertar)
      let clienteRes = await client.query(
        'SELECT id_cliente FROM clientes WHERE numero_documento = $1',
        [cliente.numero_documento]
      );

      let clienteId;
      if (clienteRes.rows.length > 0) {
        clienteId = clienteRes.rows[0].id_cliente;
        await client.query(
          'UPDATE clientes SET nombre = $1, apellido = $2, telefono = $3, email = $4, direccion = $5 WHERE id_cliente = $6',
          [cliente.nombre, cliente.apellido, cliente.telefono, cliente.email, cliente.direccion, clienteId]
        );
      } else {
        const nuevoCliente = await client.query(
          'INSERT INTO clientes (numero_documento, nombre, apellido, telefono, email, direccion) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id_cliente',
          [cliente.numero_documento, cliente.nombre, cliente.apellido, cliente.telefono, cliente.email, cliente.direccion]
        );
        clienteId = nuevoCliente.rows[0].id_cliente;
      }

      // 2. Moto (Verificar o insertar)
      let motoRes = await client.query(
        'SELECT id_moto FROM motos WHERE placa = $1',
        [moto.placa]
      );

      let motoId;
      if (motoRes.rows.length > 0) {
        motoId = motoRes.rows[0].id_moto;
        await client.query('UPDATE motos SET id_cliente = $1, marca = $2 WHERE id_moto = $3', [clienteId, moto.marca, motoId]);
      } else {
        const nuevaMoto = await client.query(
          'INSERT INTO motos (id_cliente, placa, marca) VALUES ($1, $2, $3) RETURNING id_moto',
          [clienteId, moto.placa, moto.marca]
        );
        motoId = nuevaMoto.rows[0].id_moto;
      }

      // 3. Crear la Orden de Reparación básica (Estado por defecto 'Pendiente')
      const nuevaReparacion = await client.query(
        `INSERT INTO reparaciones 
        (id_cliente, id_moto, diagnostico, observaciones, estado) 
        VALUES ($1, $2, $3, $4, $5) RETURNING id_reparacion`,
        [
          clienteId, 
          motoId, 
          reparacion.diagnostico, 
          reparacion.observaciones || '', 
          'Pendiente'
        ]
      );

      await client.query('COMMIT');
      client.release();

      return NextResponse.json({ 
        success: true, 
        id_reparacion: nuevaReparacion.rows[0].id_reparacion 
      }, { status: 201 });

    } catch (err) {
      await client.query('ROLLBACK');
      client.release();
      throw err;
    }

  } catch (error) {
    console.error("Error al registrar orden:", error);
    return NextResponse.json({ success: false, error: "Error interno al registrar el ingreso" }, { status: 500 });
  }
} 