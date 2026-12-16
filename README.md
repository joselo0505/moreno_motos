# Moreno Motos Herramientas SAS

Sistema de gestión integral para taller de motos: **inventario**, **servicio técnico** (órdenes de trabajo), **facturación electrónica** y **clientes**.

## Descripción

- Dos locales sincronizados en una sola plataforma centralizada:
  - **Local de repuestos y accesorios** → inventario y ventas.
  - **Local de servicio técnico** → órdenes de trabajo, prefacturas y facturación.
- Objetivos: trazabilidad total, control de stock exacto y cero rechazos al enviar comprobantes a **Aliaddo**.
- Facturación electrónica mediante la API de Aliaddo (integración pendiente, ver sección más abajo).

## Stack tecnológico

| Capa | Tecnología |
|---|---|
| Backend | Next.js (App Router) + TypeScript — API Routes |
| Acceso a datos | `pg` (PostgreSQL) |
| Frontend | Electron + React + TypeScript + Material UI (`electron-vite`) |
| Base de datos | PostgreSQL |

## Estructura del proyecto

```
funcionalidad/
├── backend/
│   ├── src/app/api/        # Rutas de la API (un route.ts por recurso)
│   ├── src/lib/            # auth, http, transaccion, auditoria, inventario, aliaddo
│   └── db/migrations/      # Migraciones SQL
├── frontend/
│   └── src/renderer/src/   # App React: api/, context/, components/
└── docs/                   # Pruebas manuales (backend y frontend)
```

## Requisitos previos

- Node.js 18+
- PostgreSQL corriendo en `localhost:5432`

## Configuración (variables de entorno)

### Backend (`backend/.env.local`)

Usa `backend/.env.example` como plantilla:

```env
# Conexión a PostgreSQL
DATABASE_URL="postgresql://postgres:TU_PASSWORD@localhost:5432/Taller"

# Secreto para firmar los tokens de sesión
AUTH_SECRET="cambia-este-secreto-en-produccion"

# Aliaddo (pendiente de confirmar endpoint/formato)
ALIADDO_BASE_URL=""
ALIADDO_TOKEN=""
```

> Los archivos `.env*` están ignorados por Git. Nunca versiones credenciales.

### Frontend (`frontend/.env`)

```env
VITE_API_URL=http://localhost:3000
```

## Base de datos

Migraciones en `backend/db/migrations/` (aplicar en orden):

| Archivo | Contenido |
|---|---|
| `001_schema_base.sql` | `clientes`, `motos`, `tecnicos`, `actividades`, `repuestos`, `reparaciones`, `reparacion_actividades`, `reparacion_repuestos` |
| `002_modulos_faltantes.sql` | `usuarios` (roles), `stock_minimo`, `prefacturas`, `facturas` (CUFE/estados), `pagos`, `movimientos_inventario`, `auditoria` |

Aplicarlas (ejemplo con `psql`):

```powershell
$env:PGPASSWORD='TU_PASSWORD'
$psql='C:\Program Files\PostgreSQL\18\bin\psql.exe'
& $psql -h localhost -U postgres -d Taller -f backend\db\migrations\001_schema_base.sql
& $psql -h localhost -U postgres -d Taller -f backend\db\migrations\002_modulos_faltantes.sql
```

### Usuario administrador inicial

La cuenta por defecto usada en las pruebas es `admin` / `admin123`. El SQL de seed (con el hash `scrypt`) está en `docs/PRUEBAS.md`.

## Cómo ejecutar

### Backend (puerto 3000)

```powershell
cd backend
npm install
npm run dev
```

### Frontend (Electron)

```powershell
cd frontend
npm install
npm run dev
```

Luego inicia sesión con **`admin` / `admin123`**.

## Roles y permisos

| Módulo | Roles |
|---|---|
| Taller y OT (crear) | Técnico de taller, Supervisor, Administrador |
| Reparaciones (asignar/actualizar) | Técnico de taller, Supervisor, Administrador |
| Prefacturas | Técnico de taller, Supervisor, Administrador |
| Facturación (emitir/consultar) | Administrador, Cajero, Supervisor |
| Pagos (registrar) | Administrador, Cajero, Supervisor |
| Inventario (movimientos) | Administrador, Supervisor |
| Alertas de stock | Administrador, Supervisor |
| Usuarios | Administrador |
| Técnicos (gestión) | Administrador, Supervisor |
| Clientes e historial (lectura) | Cualquier rol autenticado |
| Repuestos y actividades (lectura) | Cualquier rol autenticado |

> El menú del frontend oculta los módulos no permitidos, pero **el backend es la barrera real** (responde `403` si el rol no tiene permiso).

## Endpoints de la API

| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/auth/login` | Inicia sesión (devuelve token + rol) |
| GET / POST | `/api/usuarios` | Listar / crear usuarios (admin) |
| GET / POST | `/api/ordenes` | Inicializar BD / crear orden de trabajo |
| GET | `/api/reparaciones` | Listar órdenes activas |
| GET / PUT | `/api/reparaciones/[id]` | Detalle / finalizar orden |
| GET / POST | `/api/tecnicos` | Listar / crear técnicos |
| PUT / DELETE | `/api/tecnicos/[id]` | Editar / eliminar técnico |
| GET | `/api/repuestos` | Listar repuestos |
| GET | `/api/actividades` | Listar actividades (servicios) |
| GET | `/api/historial` | Historial por cédula o placa |
| GET / POST | `/api/prefacturas` | Listar / crear prefacturas |
| GET / POST | `/api/facturas` | Listar / emitir facturas |
| GET / POST | `/api/pagos` | Listar / registrar pagos |
| GET / POST | `/api/inventario/movimientos` | Listar / registrar movimientos |
| GET | `/api/inventario/alertas` | Alertas de stock mínimo |

## Autenticación

- Las rutas protegidas requieren el header `Authorization: Bearer <token>`.
- El login genera un token firmado (HMAC-SHA256) y el rol viaja dentro del token.
- El frontend guarda `token` y `rol` en `localStorage` (Electron).
- Códigos de respuesta relevantes:
  - `401` → sin sesión / token inválido o expirado.
  - `403` → sin permisos para la acción.
  - `422` → regla de negocio (ej. pago que supera el saldo o salida mayor al stock).

## Facturación electrónica (Aliaddo)

**Pendiente de integrar.** El endpoint y el formato exactos de Aliaddo están por confirmar.

- El helper `backend/src/lib/aliaddo.ts` está marcado como TODO.
- Al emitir una factura, el backend la crea en estado `Pendiente` y responde `aliaddo_pendiente: true`; el frontend muestra la nota "Integración con Aliaddo pendiente de configuración".

## Pruebas

- **Backend (curl):** `docs/PRUEBAS.md`
- **Frontend (checklist manual):** `docs/PRUEBAS_FRONTEND.md`

## Notas / estado actual

- Backend y frontend compilan sin errores (`tsc` y `npm run build`).
- El frontend es una app de escritorio; la navegación es por estado (sin router).
- Los identificadores del código (tablas, columnas, variables, rutas) están en español.
- No se versionan credenciales: contraseñas y tokens van en variables de entorno.

