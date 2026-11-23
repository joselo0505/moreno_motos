# Pruebas manuales — Backend Taller de Motos

Base de pruebas: `taller_motos_test` (se crea con `001_schema_base.sql` + `002_modulos_faltantes.sql`).
URL base: `http://localhost:3000` (levanta el backend con `npm run dev` desde `backend/`).

Antes de las pruebas, aplica el siguiente **seed** sobre `taller_motos_test` (usa `psql` con `PGPASSWORD=0505`):

```sql
-- Usuario administrador (password: admin123)
INSERT INTO usuarios (usuario, nombre, password_hash, rol)
VALUES ('admin', 'Administrador Principal', '8abc32161620f072f328e2f593541c94:22826b52c2ccc8a6cd667c968bb1ce0aa0cad5410405d3f48e1c67242115c5d536f583cd3b718483e5bca5245167a01fff9796274323301e86bae2eef2274011', 'Administrador');

-- Técnico, actividad y repuesto para las órdenes
INSERT INTO tecnicos (numero_documento, nombre, apellido, telefono, especialidad)
VALUES ('1010101010', 'Juan', 'Perez', '3001234567', 'Mecánica general');

INSERT INTO actividades (nombre_actividad, descripcion, precio_base)
VALUES ('Cambio de aceite', 'Cambio de aceite y filtro', 25000);

INSERT INTO repuestos (codigo_oem, sku, nombre, precio_venta, stock_actual, stock_minimo)
VALUES ('OEM-001', 'SKU-ACEITE', 'Aceite 4T 1L', 30000, 10, 2);
```

> En una base recién creada los ids quedan en 1: `id_tecnico=1`, `id_actividad=1`, `id_repuesto=1`.

---

## 1. Login

```bash
curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"usuario":"admin","password":"admin123"}'
```

Respuesta esperada: `200` con `{ success: true, token, usuario: {...} }`.

Copia el `token` y úsalo en `TOKEN` para el resto de pruebas:
```bash
TOKEN="<pega-aqui-el-token>"
```

## 2. Crear usuario

```bash
curl -s -X POST http://localhost:3000/api/usuarios \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"usuario":"cajero1","nombre":"Cajero Uno","password":"cajero123","rol":"Cajero"}'
```

Respuesta esperada: `201` con `{ success: true, data: {...} }`.

## 3. Crear una OT (orden de trabajo)

```bash
curl -s -X POST http://localhost:3000/api/ordenes \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "cliente": {"numero_documento":"1234567890","nombre":"Carlos","apellido":"Lopez","telefono":"3001112233","email":"carlos@mail.com","direccion":"Calle 1"},
    "moto": {"placa":"ABC12D","marca":"Yamaha"},
    "reparacion": {"diagnostico":"Cambio de aceite","observaciones":"Mantenimiento"}
  }'
```

Respuesta esperada: `201` con `{ success: true, id_reparacion }`. Guarda el `id_reparacion` (ej. `ID_OT`).

## 4. Finalizar / editar OT (descuenta stock)

```bash
curl -s -X PUT http://localhost:3000/api/reparaciones/$ID_OT \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"id_tecnico":1,"actividades_ids":[1],"repuestos_seleccionados":[{"id_repuesto":1,"cantidad":1}]}'
```

Respuesta esperada: `200` con `{ success: true, totalPagar }`.

## 5. Crear prefactura desde la OT

```bash
curl -s -X POST http://localhost:3000/api/prefacturas \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d "{\"id_reparacion\":$ID_OT}"
```

Respuesta esperada: `201` con `{ success: true, data: { prefactura, actividades, repuestos } }`. Guarda el `id_prefactura` (ej. `ID_PF`).

## 6. Emitir factura (Aliaddo queda pendiente por TODO)

```bash
curl -s -X POST http://localhost:3000/api/facturas \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d "{\"id_prefactura\":$ID_PF}"
```

Respuesta esperada: `201` con `{ success: true, data: { factura, aliaddo_pendiente: true } }`.
Guarda el `id_factura` (ej. `ID_FAC`).

## 7. Registrar pago que supera el saldo (debe fallar con 422)

```bash
curl -s -X POST http://localhost:3000/api/pagos \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d "{\"id_factura\":$ID_FAC,\"monto\":99999999,\"metodo_pago\":\"Efectivo\"}"
```

Respuesta esperada: `422` con `{ success: false, error: "El monto supera el saldo pendiente de la factura", saldo_pendiente }`.

## 8. Movimiento de salida mayor al stock (debe fallar con 422)

```bash
curl -s -X POST http://localhost:3000/api/inventario/movimientos \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"id_repuesto":1,"tipo":"salida","cantidad":999999,"motivo":"prueba"}'
```

Respuesta esperada: `422` con `{ success: false, error: "Stock insuficiente para realizar la salida" }`.

## 9. Editar dos veces una OT sin descuento doble de stock

1. Consulta el stock antes de editar (debe ser `9` tras el paso 4):
   ```sql
   SELECT stock_actual FROM repuestos WHERE id_repuesto = 1;
   ```

2. Vuelve a ejecutar el PUT del paso 4 con los mismos datos (re-edición):
   ```bash
   curl -s -X PUT http://localhost:3000/api/reparaciones/$ID_OT \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer $TOKEN" \
     -d '{"id_tecnico":1,"actividades_ids":[1],"repuestos_seleccionados":[{"id_repuesto":1,"cantidad":1}]}'
   ```

3. Verifica el stock otra vez. Debe seguir en `9` (no en `8`):
   ```sql
   SELECT stock_actual FROM repuestos WHERE id_repuesto = 1;
   ```

   Si el resultado es `9`, el stock **no** se descuenta dos veces (RN-008).
