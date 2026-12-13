## Why

HU-22 (RF-29, RF-34) requiere que Veterinario o Técnico Veterinario pueda corregir una vacunación ya registrada sin perder trazabilidad. Hoy el sistema solo permite registrar y consultar vacunaciones (HU-21): no existe edición ni historial de cambios, por lo que un error en fecha, vacuna, lote, dosis u observaciones obliga a conservar un dato incorrecto en el esquema de vacunación del paciente.

## What Changes

- Agregar edición de vacunaciones registradas (fecha de aplicación, vacuna, laboratorio, lote, dosis, fecha de la próxima vacuna y observaciones) mediante API y formulario de edición.
- Incorporar `vaccineId` a `Vaccination` para precargar la vacuna seleccionada; se conserva la copia de nombre y laboratorio usada por HU-21.
- Crear un historial de cambios dedicado y de solo lectura para vacunaciones: una entrada por campo modificado con valor anterior, valor nuevo, usuario y fecha/hora. HU-21 no tiene historial propio, solo auditoría genérica.
- Registrar automáticamente los cambios al guardar, conservar entradas previas y no generar entradas cuando no hay cambios reales.
- Mostrar usuario que aplicó y fecha/hora de registro en modo solo lectura durante la edición.
- Reutilizar las validaciones de HU-21 (obligatorios, fechas, dosis y lote) y conservar los datos previos ante errores.
- Exponer el historial de cambios en el detalle de la vacunación en modo solo lectura.
- Diferir la regla de "no editar vacunación anulada" (Escenario 10) a HU-24, porque aún no existe estado de anulación ni su modelo.

## Capabilities

### New Capabilities

- `vaccination-editing`: reglas de negocio y API para editar una vacunación activa, detectar cambios reales, validar datos y registrar automáticamente el historial de cambios append-only con auditoría.
- `vaccination-editing-ui`: formulario de edición y visualización del historial de cambios en la ficha del paciente, con campos de auditoría en solo lectura, mensajes de éxito/error y bloqueo de guardado sin cambios.

### Modified Capabilities

- Ninguna: no existe una capability de vacunación en `openspec/specs/`; HU-21 vive todavía como cambio y no se modifica desde esta propuesta.

## Impact

- **Backend**: módulo `vaccinations` (nuevo DTO, servicio de edición, repositorio, controlador y respuesta), `pets` sin cambios funcionales, `audit` reutilizado para la acción de actualización.
- **Datos**: `Vaccination` agrega `vaccineId`; nuevo modelo de historial de cambios de vacunación y su migración Prisma. Requiere autorización explícita antes de crear/aplicar la migración.
- **Frontend**: `modules/vaccinations` agrega formulario de edición, servicio API y componente de historial; la sección de vacunaciones de la ficha del paciente incorpora acciones de edición y detalle.
- **Permisos**: se usa `vaccinations:update` (ya asignado a Veterinario y Técnico Veterinario); `vaccinations:read` para consultar el historial.
- **Dependencias**: HU-21 integrada como base. Escenario 10 queda condicionado a HU-24; HU-23 reutilizará el historial en su detalle.
- **Pruebas**: unitarias/e2e de API y frontend para los escenarios 1 a 9, casos límite y no regresión de HU-21.
