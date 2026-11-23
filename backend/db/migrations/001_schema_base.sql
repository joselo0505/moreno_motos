-- 001_schema_base.sql
-- Esquema base del taller. Extraído del GET de /api/ordenes (que hoy crea
-- estas tablas en caliente) y dejado como migración reproducible para poder
-- levantar la base de prueba taller_motos_test.

-- 1. Clientes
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

-- 2. Motos
CREATE TABLE IF NOT EXISTS motos (
    id_moto SERIAL PRIMARY KEY,
    id_cliente INT NOT NULL REFERENCES clientes(id_cliente) ON DELETE CASCADE,
    placa VARCHAR(10) NOT NULL UNIQUE,
    marca VARCHAR(50) NOT NULL,
    fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Técnicos
CREATE TABLE IF NOT EXISTS tecnicos (
    id_tecnico SERIAL PRIMARY KEY,
    numero_documento VARCHAR(20) NOT NULL UNIQUE,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    telefono VARCHAR(20),
    especialidad VARCHAR(100),
    estado BOOLEAN DEFAULT TRUE
);

-- 4. Actividades (Servicios / Mano de Obra)
CREATE TABLE IF NOT EXISTS actividades (
    id_actividad SERIAL PRIMARY KEY,
    nombre_actividad VARCHAR(150) NOT NULL,
    descripcion TEXT,
    precio_base NUMERIC(10,2) DEFAULT 0.00
);

-- 5. Repuestos (Inventario)
CREATE TABLE IF NOT EXISTS repuestos (
    id_repuesto SERIAL PRIMARY KEY,
    codigo_oem VARCHAR(50),
    sku VARCHAR(50) NOT NULL UNIQUE,
    nombre VARCHAR(150) NOT NULL,
    precio_venta NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    stock_actual INT NOT NULL DEFAULT 0
);

-- 6. Reparaciones (Orden de Servicio)
-- Nota: id_tecnico se deja NULLABLE para permitir crear la orden sin técnico
-- (RN-012). El código original lo declaraba NOT NULL, pero el POST de
-- /api/ordenes no envía id_tecnico, lo que rompía la creación.
CREATE TABLE IF NOT EXISTS reparaciones (
    id_reparacion SERIAL PRIMARY KEY,
    id_cliente INT NOT NULL REFERENCES clientes(id_cliente),
    id_moto INT NOT NULL REFERENCES motos(id_moto),
    id_tecnico INT REFERENCES tecnicos(id_tecnico),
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

-- 7. Reparación - Actividades (Múltiples Trabajos)
CREATE TABLE IF NOT EXISTS reparacion_actividades (
    id_reparacion_actividad SERIAL PRIMARY KEY,
    id_reparacion INT NOT NULL REFERENCES reparaciones(id_reparacion) ON DELETE CASCADE,
    id_actividad INT NOT NULL REFERENCES actividades(id_actividad),
    precio_cobrado NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    observaciones TEXT
);

-- 8. Reparación - Repuestos (Múltiples Piezas)
CREATE TABLE IF NOT EXISTS reparacion_repuestos (
    id_reparacion_repuesto SERIAL PRIMARY KEY,
    id_reparacion INT NOT NULL REFERENCES reparaciones(id_reparacion) ON DELETE CASCADE,
    id_repuesto INT NOT NULL REFERENCES repuestos(id_repuesto),
    cantidad INT NOT NULL DEFAULT 1,
    precio_unitario NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    subtotal NUMERIC(10,2) GENERATED ALWAYS AS (cantidad * precio_unitario) STORED
);
