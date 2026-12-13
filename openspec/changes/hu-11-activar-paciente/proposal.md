## Why

Un paciente «Inactivo» no aparece al agendar citas ni en la gestión normal de la clínica. Cuando vuelve a atenderse, el Recepcionista o el Gerente necesitan reactivarlo sin perder sus datos ni su historial. HU-11 cubre esa acción.

## What Changes

- Nuevo endpoint `PATCH /pets/:patientId/activate` (permiso `pets:activate`: Recepcionista y Gerente).
- `INACTIVE → ACTIVE` con el mensaje «Paciente activado exitosamente». Un paciente ya activo responde lo mismo sin escribir; uno «De baja» responde 400 y no cambia.
- La fecha y el usuario de la activación quedan en la auditoría («Activar» / «Pacientes», `Inactivo → Activo`), igual que en HU-05 para clientes. No se agregan columnas.
- Frontend: botón «Activar» en la ficha del paciente con confirmación, visible solo con `pets:activate` y para pacientes «Inactivo».
- Al quedar «Activo», el paciente aparece en el formulario de citas del Módulo 2, que ya filtra por estado `ACTIVE` (no requiere cambios en ese módulo).

## Capabilities

### New Capabilities
- `patient-activation`: activación de pacientes por API, con estados permitidos, permisos y auditoría.
- `patient-activation-ui`: acción «Activar» en la ficha del paciente.

### Modified Capabilities
- `audit-log`: se agrega la acción «Activar» del módulo «Pacientes» (requisito nuevo).

## Impact

- **API:** `src/modules/pets/` (servicio `ActivatePatientService` y ruta en `patients.controller.ts`).
- **Frontend:** ficha del paciente en `src/modules/pets/pages/patients-page.tsx` y su servicio.
- **Datos:** sin cambios de esquema.
- **Dependencias:**
  - HU-12 (ficha del paciente): integrada en `development`.
  - HU-10 (Inactivar paciente): **no existe todavía** y no forma parte de este cambio. Mientras no se implemente, los únicos pacientes inactivos son los de la semilla de QA. Se usa un servicio propio (`ActivatePatientService`) para no chocar con quien implemente HU-10.
  - Módulo 2 (citas): ya excluye a los pacientes no activos.
