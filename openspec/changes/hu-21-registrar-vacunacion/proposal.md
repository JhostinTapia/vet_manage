## Why

La clínica no tiene dónde registrar las vacunas que aplica, así que no puede controlar el esquema de vacunación de cada paciente. HU-21 (RF-27, RF-28, RF-32, RF-35) permite que el Veterinario y el Técnico Veterinario registren cada vacunación con su fecha, vacuna, laboratorio, lote y dosis, y que el sistema guarde automáticamente quién la aplicó y cuándo se registró.

## What Changes

- Nueva tabla `vaccinations` y nuevo módulo `src/modules/vaccinations/` (creado desde `_template`).
- `POST /pets/:patientId/vaccinations` (permiso `vaccinations:create`): registra la vacunación con el mensaje «Vacunación registrada exitosamente».
- `GET /pets/:patientId/vaccinations` (permiso `vaccinations:read`): lista básica de vacunaciones del paciente para mostrar la nueva (Esc. 1). Los filtros de consulta quedan para HU-23.
- `GET /vaccinations/vaccines` (permiso `vaccinations:create`): vacunas disponibles para elegir. **Por ahora es una lista fija** detrás de la interfaz `VaccineCatalog`; se reemplazará por los productos del inventario (Módulo 3) cuando ese módulo los exponga. La pantalla muestra que este apartado está en desarrollo y fuera de las pruebas de QA.
- Validaciones de la HU: campos obligatorios, fecha de aplicación no futura, próxima vacuna posterior a la aplicación, formato de dosis (cantidad mayor que cero con unidad `ml`, `mg`, `tableta` o `dosis`) y de lote (letras, números y guiones, hasta 20).
- El responsable (usuario de la sesión) y la fecha y hora del registro los pone el servidor; no se aceptan desde la petición.
- Auditoría «Registrar» en el nuevo módulo «Vacunaciones», en la misma transacción.
- Frontend: sección «Vacunaciones» en la ficha del paciente con la lista y el botón «Registrar vacunación»; el formulario muestra el peso vigente del paciente en el encabezado (Esc. 9).

## Capabilities

### New Capabilities
- `vaccination-registration`: registro y lista básica de vacunaciones por API, con validaciones, permisos y auditoría.
- `vaccination-registration-ui`: sección de vacunaciones y formulario de registro en la ficha del paciente.

### Modified Capabilities
- `audit-log`: se agrega el módulo «Vacunaciones» con la acción «Registrar» (requisito nuevo).

## Impact

- **Datos:** cambio de esquema compartido (tabla `vaccinations` con referencias a `patients`, `users` y, opcional, `products`). Hay que avisar al grupo.
- **API:** nuevo módulo `vaccinations`; catálogo de auditoría.
- **Frontend:** ficha del paciente en `src/modules/pets/` y nuevo servicio de vacunaciones.
- **Permisos:** se reutilizan `vaccinations:create` y `vaccinations:read` (Veterinario y Técnico Veterinario, ya definidos).
- **Dependencias:**
  - HU-12 (ficha del paciente): integrada.
  - **Módulo 3 (Inventario):** todavía no exporta sus productos ni tiene la categoría «Vacunas». Por decisión del PO se usa una lista fija temporal; conectar el inventario queda como cambio posterior (solo un proveedor nuevo de `VaccineCatalog`).
  - El Técnico Veterinario no tiene `inventory:read`; por eso las vacunas se exponen con un endpoint propio bajo `vaccinations:create`.
  - Pacientes: se consultan con un servicio exportado por `PetsModule`.
