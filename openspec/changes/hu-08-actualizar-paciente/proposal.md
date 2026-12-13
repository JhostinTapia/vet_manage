## Why

Hoy un paciente solo se puede registrar (HU-07) y consultar (HU-12). Si cambian su peso, su talla o su estado reproductivo, o si se registró un dato con error, no hay forma de corregirlo. HU-08 (RF-06) permite que el Recepcionista, el Gerente y el Veterinario actualicen los datos del paciente sin perder la asociación con su cliente ni su código.

## What Changes

- Nuevo endpoint `PATCH /pets/:patientId` (permiso `pets:update`) para editar nombre, especie, raza, género, color, fecha de nacimiento, peso, talla y estado reproductivo.
- El cliente asociado y el código `PAC-` no se modifican: si llegan en la petición se rechaza con 400 y nunca se escriben.
- Solo se editan pacientes «Activo» o «Inactivo»; un paciente «De baja» responde 409.
- Mismas reglas y mensajes que el registro (HU-07): campos obligatorios, fecha de nacimiento, peso y talla mayores que cero, largos máximos, especie y raza activas y relacionadas.
- La validación es completa antes de escribir: un dato inválido no aplica ningún cambio parcial.
- Auditoría «Actualizar» / «Pacientes» con los campos modificados (antes y después), en la misma transacción.
- Frontend: botón «Editar» en la ficha del paciente para quien tiene `pets:update` y el paciente no está dado de baja; formulario de edición con el código y el cliente en solo lectura.

## Capabilities

### New Capabilities
- `patient-update`: actualización de los datos de un paciente por API, con validaciones, estados permitidos, permisos y auditoría.
- `patient-update-ui`: edición del paciente desde su ficha en `/pets`.

### Modified Capabilities
- `audit-log`: se agrega la acción «Actualizar» del módulo «Pacientes» (requisito nuevo, sin cambiar los existentes).

## Impact

- **API:** `src/modules/pets/` (DTO, servicio `UpdatePatientService`, ruta en `patients.controller.ts`). Las reglas de validación de HU-07 se extraen a un archivo compartido para no duplicarlas.
- **Frontend:** `src/modules/pets/` (servicio, formulario en modo edición, ficha del paciente).
- **Datos:** sin cambios de esquema ni migraciones.
- **Permisos:** se reutiliza `pets:update` (Recepcionista, Gerente y Veterinario); el Técnico Veterinario no lo tiene.
- **Dependencias:** HU-07 (registro) y HU-12 (ficha en `/pets`), ambas integradas en `development`.
