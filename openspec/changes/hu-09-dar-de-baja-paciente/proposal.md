## Why

La HU-09 (RF-07) requiere que Gerente o Veterinario puedan dar de baja definitiva a un paciente desde su ficha en `/pets`, conservando sus datos e historial clínico. Hoy `Patient` solo tiene `status RecordStatus` sin metadatos de baja, no existe endpoint/UI de desactivación, y no se bloquea la baja ante citas futuras pendientes.

## What Changes

- Agregar baja definitiva de paciente: `PATCH /api/v1/pets/:patientId/deactivate` con `{ reason }`, protegido por `pets:deactivate` (solo Gerente/Veterinario según catálogo actual).
- Persistir metadatos de baja en `patients`: `deactivated_at`, `deactivated_by_id` (FK `users`, `ON DELETE RESTRICT`), `deactivation_reason` VARCHAR(500). **Migración Prisma autorizada por el usuario.**
- Reglas de negocio: transición `ACTIVE|INACTIVE -> DEACTIVATED`; motivo obligatorio 1-500 tras trim; rechazar paciente inexistente/ya de baja; bloquear si existen citas futuras `PROGRAMADA` o `CONFIRMADA` con `fechaHora >= localNow(now)`; no eliminación física; no reactivación.
- Auditoría transaccional: acción catálogo `Dar de baja`, módulo `Pacientes`, registro afectado `Nombre (PAC-XXXXXX)`, `previousValue.status`, `newValue { status: "De baja", reason }`.
- Frontend `/pets`: acción “Dar de baja” en la ficha/modal de detalle solo para usuarios con `pets:deactivate` y pacientes `Activo`/`Inactivo`; modal con advertencia definitiva, motivo obligatorio, contador 500, cancelar sin cambios. Ficha de paciente `De baja` en solo lectura mostrando fecha, responsable y motivo.
- Historial clínico: accesible en solo lectura para pacientes `De baja` (Esc.3); registrar/corregir historia clínica bloqueado para pacientes `DEACTIVATED`.
- Agendamiento/selección: mantener exclusión de pacientes no-ACTIVE/DEACTIVATED en selectores de nueva cita; backend ya rechaza no-ACTIVE.

## Capabilities

### New Capabilities
- `patient-deactivation`: baja definitiva de paciente por API, con motivo, metadatos, auditoría, bloqueo por citas futuras pendientes y restricciones de estado.
- `patient-deactivation-ui`: acción/modal de baja en ficha de paciente, visibilidad por permiso, y vista de solo lectura para pacientes de baja.

### Modified Capabilities
- `patient-query-ui`: ficha de paciente expone acción de baja y metadatos de baja; historial clínico visible en solo lectura para pacientes de baja.
- `audit-log`: auditar baja de paciente con acción “Dar de baja” y módulo “Pacientes” (reusa acción de catálogo existente).

## Impact

- **DB/Prisma**: migración `add_patient_deactivation` en `patients`; relación inversa en `User`.
- **API**: `pets` controller/service/repository/DTOs; posible consulta de citas futuras vía repositorio scheduling o query Prisma acotada.
- **Frontend**: `patients-page.tsx`, `clinical-history-modal.tsx`, `patient.service.ts`, `types.ts`, estilos/tests.
- **Riesgos**: carrera cita-nueva vs baja (mitigar con lock/transacción); HU-08/HU-11 remotas no fusionadas; no mezclar P3009 ni docs QA/HUs no relacionadas.
