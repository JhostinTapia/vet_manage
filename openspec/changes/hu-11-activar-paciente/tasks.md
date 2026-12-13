## 1. Servicio y ruta (API)

- [x] 1.1 Crear `services/patients/activate-patient.service.ts` con `activate(patientId, actorId)`: 404, 400 `PATIENT_STATUS_DEACTIVATED` para «De baja», idempotente si ya está activo, y `INACTIVE → ACTIVE` con auditoría («Activar» / «Pacientes») en la misma transacción.
- [x] 1.2 Agregar `PATCH /pets/:patientId/activate` en `patients.controller.ts` con `@RequirePermissions('pets:activate')` y `ParseUUIDPipe`; registrar el servicio en `pets.module.ts`.
- [x] 1.3 Pruebas unitarias del servicio:
  - positivos: activación con auditoría, ya activo sin escribir ni auditar, solo cambia el estado;
  - negativos: 404, «De baja» sin escribir ni auditar, auditoría que falla;
  - contenido exacto de la auditoría.
- [x] 1.4 Pruebas del controlador (permiso `pets:activate`, id del usuario) y del catálogo de roles (`pets:activate` solo en Recepcionista y Gerente).

## 2. Frontend

- [x] 2.1 Agregar `activatePatient(patientId)` en el servicio de pacientes con su prueba.
- [x] 2.2 Botón «Activar» en la ficha (con `pets:activate` y estado `INACTIVE`), diálogo de confirmación con «Inactivo → Activo», actualización de la ficha y de la fila, y mensaje de éxito o error.
- [x] 2.3 Pruebas: visible solo para inactivos y con permiso, oculto para «De baja», «Activo», Veterinario y Técnico; confirmar, cancelar, botones deshabilitados mientras se guarda y error de la API.

## 3. Verificación

- [x] 3.1 API y frontend: pruebas, lint, `tsc` y build.
  - Host: API 1043 pruebas; frontend 577 pruebas (`--maxWorkers=2`); lint, `tsc` y build sin errores.
- [ ] 3.2 Prueba e2e contra la base real (incluida la cita con el paciente activado): a cargo de QA, con un paciente inactivo de la semilla mientras HU-10 no exista.
