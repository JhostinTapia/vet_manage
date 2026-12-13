## Why

HU-07 (registrar paciente) ya está implementada y activa en `openspec/specs/patient-registration/spec.md` y en los módulos `pets` (API y frontend), pero no existe la capacidad de inactivar temporalmente un paciente. HU-10 requiere que Recepcionista o Gerente puedan cambiar un paciente `ACTIVE` a `INACTIVE` para impedir su uso en nuevas citas, conservando datos e historial clínico, y bloqueando la acción cuando existan citas futuras pendientes.

## What Changes

- Agregar endpoint de inactivación de paciente en la API de `pets`, protegido con `pets:inactivate`, con transición `ACTIVE -> INACTIVE`, validaciones de existencia/estado y bloqueo por citas futuras `PROGRAMADA` o `CONFIRMADA`.
- Registrar la inactivación en auditoría en la misma transacción, con acción `Inactivar`, módulo `Pacientes`, registro afectado y valores anterior/nuevo de estado.
- Exponer en el frontend de pacientes la acción «Inactivar» solo para usuarios con `pets:inactivate` y pacientes activos, con confirmación, feedback de éxito/error y actualización del estado en la UI.
- Mantener consulta de pacientes inactivos y su historial clínico; impedir su selección en flujos que exijan paciente activo/disponible para nuevas transacciones (alineado con HU-10; integración de agendamiento solo donde exista punto de selección actual).

## Capabilities

### New Capabilities
- `patient-inactivation`: Inactivación temporal de pacientes en API (`PATCH /api/v1/pets/:patientId/inactivate`), reglas de transición, bloqueo por citas futuras pendientes, auditoría y control de acceso por `pets:inactivate`.
- `patient-inactivation-ui`: Acción de inactivar paciente en la UI de pacientes, con confirmación, visibilidad por permiso/estado y manejo de respuestas de éxito y error.

### Modified Capabilities
- `audit-log`: Agregar la acción auditada de inactivación de paciente (módulo `Pacientes`, acción `Inactivar`) a la lista de acciones auditadas.

## Impact

- **Backend (`vet-manage-api`)**: `src/modules/pets/routes/patients.controller.ts`, nuevo servicio de cambio de estado de paciente (patrón similar a clientes/especies), `PatientRepository`, DTOs/respuestas si aplica, pruebas unitarias/e2e de pets; consulta a citas en Prisma (`Cita`, estados `PROGRAMADA/CONFIRMADA`, `fechaHora`) para la regla de citas futuras.
- **Frontend (`vet-manage-frontend`)**: `src/modules/pets/pages/patients-page.tsx`, `services/patient.service.ts`, tipos/hooks/pruebas de pacientes; posible ajuste en selectores de paciente usados por agenda si exponen inactivos.
- **OpenSpec**: nuevos deltas en `openspec/changes/hu-10-inactivar-paciente/specs/` y, al archivar, actualización de specs principales.
- **Sin cambios de esquema esperados**: `Patient.status` ya usa `RecordStatus` (`ACTIVE/INACTIVE/DEACTIVATED`); no se requiere migración salvo que se detecte dato faltante durante implementación.