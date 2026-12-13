## Why

La HU-40 requiere que Administrador y Técnico Veterinario puedan inactivar procedimientos clínicos del catálogo para evitar su uso en nuevas programaciones o cobros, conservando la trazabilidad histórica. El catálogo de procedimientos ya existe (HU-39), pero carece de la acción de cambio de estado y sus controles asociados.

## What Changes

- Agregar cambio de estado (activar/inactivar) para procedimientos clínicos del catálogo en API y frontend.
- Proteger la acción con el permiso `procedures:deactivate` y auditar cambios de estado.
- Mostrar estado y acción Inactivar/Activar en la UI del catálogo de procedimientos.
- Bloquear el uso de procedimientos inactivos en flujos futuros de agenda/facturación; la validación de agendamientos pendientes futuros se deja condicionada a que el módulo de agenda exponga una relación real procedimiento-cita (actualmente no existe en el modelo).

## Capabilities

### New Capabilities
- `procedure-catalog-status`: Inactivación/activación de procedimientos del catálogo con preservación histórica, auditoría y restricciones de uso.

### Modified Capabilities
- `procedures-catalog`: Agrega comportamiento de estado (activo/inactivo) y control de disponibilidad en el catálogo existente.

## Impact

- Backend: `vet-manage-api/src/modules/procedures/*`, `vet-manage-api/src/config/roles.catalog.ts`, pruebas unitarias de procedimientos.
- Frontend: `vet-manage-frontend/src/modules/catalogs/procedures-page.tsx`, `procedures.service.ts`, pruebas.
- Seguridad/RBAC: permiso existente `procedures:deactivate` asignado a Administrator y Veterinary Technician.
- Auditoría: registros de activar/inactivar en módulo Procedimientos.
