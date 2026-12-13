## Context

- HU-21 ya registra vacunaciones (RF-27, RF-28, RF-32, RF-35) en `Vaccination`, con servicio, repositorio, controlador, catálogo fijo de vacunas y formulario en la ficha del paciente.
- `Vaccination` guarda copia de `vaccineName` y `laboratory`, pero **no guarda el `vaccineId` seleccionado**. No tiene `updatedAt` ni estado de anulación.
- HU-21 usa la auditoría genérica (`AuditLog`) al registrar; **no existe historial de cambios por vacunación**. HU-22 exige un historial propio, de solo lectura, con valor anterior, valor nuevo, usuario y fecha/hora.
- Los permisos `vaccinations:update` y `vaccinations:read` ya existen y están asignados a Veterinario y Técnico Veterinario.
- HU-24 (anulación) no está implementada; por decisión de alcance, el Escenario 10 de HU-22 se difiere a HU-24.
- Restricción del proyecto: las migraciones y cambios de schema requieren autorización explícita antes de ejecutarse.

## Goals / Non-Goals

**Goals:**
- Editar vacunaciones activas reutilizando las validaciones y el catálogo de vacunas de HU-21.
- Persistir `vaccineId` para precargar la vacuna en el formulario de edición.
- Detectar cambios reales por campo y registrar automáticamente un historial append-only con auditoría de usuario y fecha/hora.
- Exponer el historial en modo solo lectura y no generar entradas cuando no cambia nada.
- Mantener los datos previos y no escribir historial cuando la validación falla.

**Non-Goals:**
- Anular vacunaciones o bloquear la edición de una vacunación anulada (Escenario 10): queda para HU-24.
- Implementar la consulta cronológica y filtros de HU-23; solo se expone el historial que HU-23 podrá reutilizar.
- Integrar el inventario real del Módulo 3; se mantiene el catálogo fijo de HU-21.
- Editar el usuario que aplicó o la fecha/hora de registro.
- Implementar desparasitaciones (HU-26).

## Decisions

### 1. Modelo `Vaccination`: agregar `vaccineId`
- **Decisión**: agregar `vaccineId String? @map("vaccine_id") @db.VarChar(100)`, nullable para no romper registros existentes.
- **Rationale**: el formulario necesita saber qué opción del catálogo estaba seleccionada. Se conserva la copia de `vaccineName` y `laboratory` para que el historial no dependa del catálogo.
- **Alternativa**: emparejar por nombre de vacuna al abrir el formulario. Descartada por ambigüedad y fragilidad si el catálogo cambia.
- **Laboratorio**: se deriva de la vacuna seleccionada, igual que en HU-21; no se edita como texto libre.

### 2. Historial dedicado `VaccinationChange` (append-only)
- **Decisión**: crear `VaccinationChange` con `id`, `vaccinationId` (FK Restrict), `field` (enum o varChar), `previousValue` (texto nullable), `newValue` (texto nullable), `changedById` (FK User Restrict) y `changedAt` (default now). Sin endpoints de creación, edición ni borrado manual: solo los escribe el servicio de edición.
- **Rationale**: HU-21 no tiene historial propio; la auditoría genérica no permite mostrar el detalle por vacunación que pide HU-22/HU-23. Una fila por campo modificado facilita el listado y la lectura.
- **Campos registrados**: `applicationDate`, `vaccine` (nombre), `laboratory`, `lot`, `dose`, `nextDoseDate`, `observations`. Los valores se guardan ya formateados para mostrar (fechas `DD-MM-AAAA`, dosis `cantidad unidad`, vacío como `null`).
- **Alternativa**: reutilizar `AuditLog`. Descartada porque mezcla dominios, no está indexado por vacunación y no ofrece el detalle requerido.
- **Alternativa**: guardar un JSON de cambios en `Vaccination`. Descartada por menor consultabilidad y dificultad para conservar entradas.

### 3. Contrato API de edición e historial
- **Decisión**:
  - `PUT /pets/:patientId/vaccinations/:vaccinationId` con permiso `vaccinations:update` para actualizar y devolver la vacunación actualizada con el mensaje `Vacunación actualizada correctamente`.
  - `GET /pets/:patientId/vaccinations/:vaccinationId/changes` con permiso `vaccinations:read` para listar el historial en orden cronológico ascendente.
  - `PUT` sin cambios reales responde `200` con el mensaje `No se detectaron cambios para guardar` y no escribe historial ni auditoría.
- **Rationale**: separa la edición de la lectura del historial, no altera el contrato de lista de HU-21 y HU-23 podrá reutilizar el endpoint.
- **Validación de pertenencia**: la vacunación debe pertenecer al paciente de la ruta; si no, `404`.

### 4. Detección de cambios y transacción
- **Decisión**: normalizar la entrada, comparar contra el registro actual y calcular la lista de campos modificados. Si está vacía, no se actualiza ni se registra historial. Si hay cambios, en una sola transacción se actualiza `Vaccination`, se insertan las filas de `VaccinationChange` y se registra `AuditLog` con acción `Actualizar`.
- **Rationale**: garantiza atomicidad y evita historial parcial. Se registran solo los campos que realmente cambian.
- **Diff de vacuna**: si cambia `vaccineId`, se registra `vaccine` (nombre anterior/nuevo) y `laboratory` cuando el laboratorio también cambie.

### 5. Validaciones de edición
- **Decisión**: reutilizar `vaccination-rules.ts` de HU-21: obligatorios `applicationDate`, `vaccineId`, `lot`, `dose`; fecha de aplicación no futura ni anterior al nacimiento; próxima vacuna posterior a la aplicación; dosis con cantidad > 0 y unidad; lote `[A-Za-z0-9-]{1,20}`; observaciones hasta 500 caracteres. La vacuna debe existir en el catálogo.
- **Rationale**: mantiene consistencia entre registro y edición y evita reglas divergentes.
- **Comportamiento ante error**: no se actualiza la vacunación, no se agrega historial y se devuelven los campos inválidos para resaltarlos en la UI.
- **DTO**: no declara `appliedById`, `createdAt` ni `id`; el `ValidationPipe` global rechaza esos campos si llegan.

### 6. Frontend
- **Decisión**: en la sección de vacunaciones, agregar acción `Editar` visible con `vaccinations:update`. Abrir un formulario precargado con los datos actuales, mostrar usuario y fecha/hora de registro en solo lectura y botón `Guardar cambios`. Tras guardar, actualizar la fila y mostrar toast de éxito.
- **Historial**: panel de solo lectura dentro del formulario/detalle con entradas tipo `Lote: "A123" cambia a "B456"`, usuario y `DD-MM-AAAA HH:mm`; sin controles de edición ni borrado.
- **Sin cambios**: mostrar `No se detectaron cambios para guardar` y no cerrar el formulario.
- **Errores**: reutilizar el esquema de validación de HU-21, resaltar campos y conservar los valores ingresados/datos previos según el caso.
- **Rationale**: reutiliza componentes y estilos existentes de vacunaciones y mantiene la experiencia de la ficha del paciente.

### 7. Migración y despliegue
- Agregar `vaccine_id` nullable a `vaccinations` y crear la tabla `vaccination_changes` con sus índices y FKs.
- Ejecutar `prisma generate` y pruebas en base vacía antes de aplicar en entornos compartidos.
- La migración no se crea ni aplica sin autorización explícita.

## Risks / Trade-offs

- **[Escenario 10 sin implementar] →** Se documenta como dependencia de HU-24; no se agrega estado de anulación en este cambio. QA debe excluirlo de la validación de HU-22.
- **[Registros antiguos sin `vaccineId`] →** Al editar, si falta, se intenta emparejar por nombre con el catálogo; si no hay coincidencia, se exige seleccionar la vacuna antes de guardar.
- **[Catálogo fijo temporal] →** El cambio de vacuna se limita a las opciones disponibles; la integración con el inventario sigue pendiente de HU-21/Módulo 3.
- **[Formato de valores en el historial] →** Si se guardan valores formateados, un cambio futuro de formato no altera entradas antiguas; se acepta como ventaja de trazabilidad.
- **[Migración compartida] →** Avisar al grupo y verificar en base vacía; rollback: eliminar tabla `vaccination_changes` y columna `vaccine_id`.
- **[Historial visible en HU-23] →** El endpoint de historial se diseña reutilizable, pero esta propuesta no implementa la vista de detalle de HU-23.

## Migration Plan

1. Con autorización, actualizar `prisma/schema/vaccinations.prisma` y generar la migración.
2. Ejecutar `prisma migrate` en base vacía/local y `prisma generate`.
3. Desplegar backend y frontend juntos; el campo `vaccineId` nullable permite convivir con registros previos.
4. Rollback: revertir despliegue y eliminar `vaccination_changes` y la columna `vaccine_id`.

## Open Questions

- Ninguna bloqueante. La anulación (HU-24) se resolverá en su propio cambio, agregando estado y motivo, y reutilizando el historial si aplica.
