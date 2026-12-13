## Why

Un Tipo de Procedimiento Clínico que ya no se utiliza no debe seguir disponible al crear nuevos procedimientos del catálogo, pero los procedimientos e historiales que lo usaron deben conservar su información. HU-38 cubre la inactivación (y reactivación) de esos tipos.

## What Changes

- Nuevos endpoints `PATCH /procedure-types/:id/status`, `PATCH /procedure-types/:id/inactivate` y `PATCH /procedure-types/:id/activate`, protegidos con el permiso existente `procedure-types:inactivate`.
- `Activo → Inactivo` con el mensaje «Tipo de procedimiento inactivado correctamente»; `Inactivo → Activo` con «Tipo de procedimiento activado correctamente». Repetir la operación sobre el estado ya alcanzado responde `409` («ya está inactivo»/«ya está activo») y no escribe.
- La transición de estado queda en la auditoría («Inactivar»/«Activar» / «Tipos de procedimiento», `Activo → Inactivo` o `Inactivo → Activo`) en la misma transacción. No se agregan columnas.
- Frontend: columna «Acciones» con el botón «Inactivar» (o «Activar» para un tipo inactivo) en la gestión de Tipos de Procedimiento de `/catalogs`, visible solo con `procedure-types:inactivate` y con confirmación previa.
- Los Tipos inactivos siguen excluidos del formulario de creación de procedimientos porque ese formulario ya consume `GET /procedure-types/active`; los procedimientos existentes conservan su relación y no se modifican.

## Capabilities

### New Capabilities
- `procedure-type-inactivation`: cambio de estado (`isActive`) de un Tipo de Procedimiento por API, con validaciones, permisos y auditoría.
- `procedure-type-inactivation-ui`: acción «Inactivar»/«Activar» en la lista de Tipos de Procedimiento de `/catalogs`.

### Modified Capabilities
- `audit-log`: se agregan las acciones «Inactivar» y «Activar» del módulo «Tipos de procedimiento».

## Impact

- **API:** `src/modules/procedure-types/` (DTO, servicio `ChangeProcedureTypeStatusService`, rutas y repositorio) y `src/config/roles.catalog.ts` (permiso para Administrador y Técnico Veterinario).
- **Frontend:** `src/modules/catalogs/procedure-types-page.tsx` y `procedure-types.service.ts`.
- **Datos:** sin cambios de esquema; el campo `isActive` ya existe en `ProcedureType`.
- **Dependencias:** HU-37 (registro de tipos) y HU-39 (registro de procedimientos) ya integradas; el formulario de procedimientos usa `listActive()`.

## Non-goals

- Dar de baja o eliminar tipos de procedimiento.
- Editar nombre o descripción de un tipo (no forma parte de HU-38).
- Cambiar el formulario de creación de procedimientos (ya filtra por tipos activos).
- Reescribir el historial clínico o los reportes de procedimientos ya registrados.
