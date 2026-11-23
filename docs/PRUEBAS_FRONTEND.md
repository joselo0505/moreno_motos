# Pruebas manuales — Frontend (Electron + React)

Requisitos previos:
- Backend corriendo en `http://localhost:3000` (`npm run dev` en `backend/`).
- Base `taller_motos_test` con el seed de `docs/PRUEBAS.md` (admin/admin123, y un cajero).
- Frontend corriendo (`npm run dev` en `frontend/`).

## 1. Login por rol
- Inicia sesión con `admin` / `admin123` → entra y ve todos los módulos (Administrador).
- Cierra sesión y entra con un usuario `Cajero` → debe ver solo: Facturación y Clientes/historial.
  - No debe ver: Taller, Reparaciones, Prefacturas, Inventario, Alertas, Técnicos, Usuarios.
- Repite con los roles `Tecnico de taller` y `Supervisor` para validar su menú.

## 2. Menú según rol
- Verifica que el menú lateral solo muestra los módulos permitidos para el rol.
- El backend es la barrera real: si se intenta una ruta no permitida, la pantalla debe mostrar "Sin permisos para esta acción".

## 3. Crear prefactura desde una OT
- Como admin: Taller y OT → crea una OT (cliente, moto, diagnóstico).
- Reparaciones → selecciona la OT, asigna técnico + actividad + repuesto y pulsa "Guardar y Calcular en BD".
- En el modal, pulsa "Crear prefactura" → debe crearse.
- Pulsa "Crear prefactura" otra vez → debe mostrar "La reparación ya tiene prefactura".

## 4. Emitir factura
- Prefacturas → en una prefactura sin factura, pulsa "Emitir factura".
- Debe aparecer la nota "Integración con Aliaddo pendiente de configuración" (respuesta con `aliaddo_pendiente`).

## 5. Pago que supera el saldo
- Facturación → abre "Detalle / Pago" de una factura.
- Registra un valor mayor al saldo pendiente → debe mostrar el mensaje del servidor (422).

## 6. Salida mayor al stock
- Inventario → elige un repuesto, tipo "Salida", cantidad mayor al stock → debe mostrar el mensaje del servidor (422).

## 7. Alertas de stock
- Alertas de stock → lista los repuestos con `stock_actual <= stock_minimo`.
- Puedes provocar una alerta bajando el stock (Inventario) o subiendo el mínimo.

## 8. Crear usuario
- Usuarios (solo admin) → crea un usuario con contraseña de menos de 8 caracteres → el formulario debe avisar.
- Crea un usuario con contraseña válida (≥ 8) → debe crearse y aparecer en la lista.

## Estados de carga y error
- Cada pantalla muestra un spinner mientras carga y un mensaje de error legible si falla.
- Los mensajes de error provienen del servidor (no se reemplazan por textos inventados).
