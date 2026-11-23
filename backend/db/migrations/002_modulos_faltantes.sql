-- 002_modulos_faltantes.sql
-- Módulos faltantes: usuarios/roles, prefacturas, facturas electrónicas,
-- pagos, movimientos de inventario y auditoría.

-- 9. Usuarios y roles (RN-023)
CREATE TABLE IF NOT EXISTS usuarios (
    id_usuario SERIAL PRIMARY KEY,
    usuario VARCHAR(50) NOT NULL UNIQUE,
    nombre VARCHAR(100) NOT NULL,
    password_hash TEXT NOT NULL,
    rol VARCHAR(30) NOT NULL DEFAULT 'Tecnico de taller',
    estado BOOLEAN NOT NULL DEFAULT TRUE,
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_usuarios_rol CHECK (rol IN ('Tecnico de taller', 'Supervisor', 'Administrador', 'Cajero'))
);

-- 10. Alerta de stock mínimo (RN-009)
ALTER TABLE repuestos ADD COLUMN IF NOT EXISTS stock_minimo INT NOT NULL DEFAULT 0;

-- 11. Prefacturas (RN-017, RN-018)
CREATE TABLE IF NOT EXISTS prefacturas (
    id_prefactura SERIAL PRIMARY KEY,
    id_reparacion INT NOT NULL REFERENCES reparaciones(id_reparacion) ON DELETE CASCADE,
    numero_prefactura VARCHAR(30) UNIQUE,
    subtotal NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    impuestos NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    total NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    estado VARCHAR(20) NOT NULL DEFAULT 'Pendiente',
    fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 12. Facturas electrónicas (RN-020, RN-021, RN-022)
CREATE TABLE IF NOT EXISTS facturas (
    id_factura SERIAL PRIMARY KEY,
    id_prefactura INT REFERENCES prefacturas(id_prefactura) ON DELETE SET NULL,
    id_reparacion INT REFERENCES reparaciones(id_reparacion),
    numero_factura VARCHAR(30) UNIQUE,
    cufe VARCHAR(120),
    estado_emision VARCHAR(20) NOT NULL DEFAULT 'Pendiente',
    estado_pago VARCHAR(20) NOT NULL DEFAULT 'Pendiente',
    valor_total NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    fecha_emision TIMESTAMP,
    respuesta_aliaddo JSONB
);

-- 13. Pagos (RN-019)
CREATE TABLE IF NOT EXISTS pagos (
    id_pago SERIAL PRIMARY KEY,
    id_factura INT NOT NULL REFERENCES facturas(id_factura) ON DELETE CASCADE,
    monto NUMERIC(12,2) NOT NULL,
    metodo_pago VARCHAR(30),
    fecha_pago TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 14. Movimientos de inventario (RN-010)
CREATE TABLE IF NOT EXISTS movimientos_inventario (
    id_movimiento SERIAL PRIMARY KEY,
    id_repuesto INT NOT NULL REFERENCES repuestos(id_repuesto),
    tipo VARCHAR(20) NOT NULL,
    cantidad INT NOT NULL,
    fecha TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    motivo TEXT,
    id_usuario INT REFERENCES usuarios(id_usuario),
    CONSTRAINT chk_movimientos_tipo CHECK (tipo IN ('entrada', 'salida', 'ajuste'))
);

-- 15. Auditoría (RN-025)
CREATE TABLE IF NOT EXISTS auditoria (
    id_auditoria SERIAL PRIMARY KEY,
    id_usuario INT REFERENCES usuarios(id_usuario),
    accion VARCHAR(50) NOT NULL,
    entidad VARCHAR(50),
    id_registro VARCHAR(50),
    detalle TEXT,
    fecha TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
