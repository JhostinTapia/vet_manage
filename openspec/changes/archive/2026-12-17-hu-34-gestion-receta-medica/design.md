## Context

- HU-30 (`modules/scheduling/appointments`) abre la atención pasando la cita de `CONFIRMADA` a `EN_CURSO` y, al guardar la atención, crea `ClinicalAttention` y pasa la cita a `FINALIZADA`. La atención es 1:1 con la cita (`appointmentId @unique`) y solo existe después de guardarse.
- La pantalla `clinical-attention-page.tsx` tiene el botón «Crear Receta» con un espacio reservado para HU-34.
- Los permisos `prescriptions:manage`, `prescriptions:read` y `prescriptions:export` ya existen y el rol Veterinario los tiene.

## Goals / Non-Goals

**Goals:** cubrir los 6 escenarios de HU-34; dejar la receta lista para que HU-35 la consulte y HU-36 genere el PDF.

**Non-Goals:** consultar recetas desde el historial (HU-35), generar el PDF (HU-36), cambiar el flujo de HU-30.

## Decisions

### 1. La receta se asocia a la cita
- `Prescription.appointmentId @unique` y `patientId`. Como la atención también es 1:1 con la cita, la receta queda asociada a la atención de esa cita aunque la receta se guarde antes que la atención.
- Alternativa descartada: `clinicalAttentionId`. La atención aún no existe mientras la receta está en elaboración, y enlazarla obligaría a modificar el servicio de HU-30.
- La respuesta incluye `clinicalAttentionId` cuando la atención ya existe.

### 2. Modelo de datos (`prisma/schema/prescriptions.prisma`)
- `Prescription`: indicaciones generales y observaciones `VarChar(100)` opcionales; `createdBy` (veterinario responsable) y `createdAt` (fecha de emisión); `updatedBy`/`updatedAt` al editar.
- `PrescriptionItem`: `position`, nombre `VarChar(100)`, presentación `VarChar(60)`, concentración `VarChar(50)?`, `doseAmount Decimal(8,2)` con `CHECK > 0`, `doseUnit` y `route` como enums, frecuencia y duración `VarChar(60)`. `@@unique([prescriptionId, position])`.
- Archivo de esquema propio para no chocar con otros cambios en `clinical.prisma`.

### 3. Guardado completo
- `PUT /scheduling/appointments/:id/prescription` recibe la receta completa. En una transacción bloquea la fila de la cita (`FOR UPDATE`, el mismo bloqueo que usa HU-30), valida el estado, crea la receta o borra sus medicamentos y vuelve a crearlos en orden.
- Agregar, editar y retirar medicamentos ocurre en el listado de la receta en elaboración (frontend); «Guardar receta médica» persiste el resultado (Esc. 1).
- Se exige al menos un medicamento para guardar.

### 4. Edición según el estado de la atención
- Editable: cita `EN_CURSO` y sin atención guardada.
- Cita `FINALIZADA` o con atención guardada: 409 `PRESCRIPTION_READ_ONLY` «La receta no se puede modificar porque la atención clínica está finalizada» y la UI la muestra en solo lectura (Esc. 4).
- Otros estados: 409 `PRESCRIPTION_INVALID_STATE` «Solo se puede registrar la receta de una atención clínica en estado 'En Curso'».

### 5. Validaciones y mensajes
Los mismos mensajes en API y frontend (`prescription-rules.ts`): nombre obligatorio de 2 a 100 caracteres; presentación obligatoria hasta 60; concentración opcional hasta 50; dosis obligatoria mayor a cero con hasta 2 decimales; unidad y vía obligatorias; frecuencia y duración obligatorias hasta 60; indicaciones y observaciones hasta 100; máximo 20 medicamentos. Los errores indican el campo (`items.N.campo`).

### 6. Frontend
`PrescriptionModal` (portal sobre la pantalla de atención): cabecera con fecha de emisión, veterinario responsable y paciente; formulario «Agregar»/«Actualizar»; listado con «Editar» y «Retirar» (con confirmación); indicaciones y observaciones; «Guardar receta médica». Si la API responde 409 al guardar, recarga la receta en solo lectura. Pide confirmación al cerrar con cambios sin guardar.

## Risks / Trade-offs

- [El criterio 1 dice «indicaciones generales observaciones (máximo 100 caracteres)»] → Se tratan como dos campos opcionales de 100 caracteres cada uno, como enumera el Esc. 5.
- [Receta sin medicamentos] → Se exige al menos uno para guardar; HU-35 y HU-36 mantienen sus validaciones para recetas vacías.
- [Los ids de los medicamentos cambian en cada guardado] → No se referencian desde otras tablas; el orden se conserva con `position`.

## Migration Plan

- Migración `20261217120000_add_prescriptions` (solo tablas y enums nuevos, sin backfill). El contenedor de la API la aplica con `prisma migrate deploy` al arrancar.
- Rollback: eliminar las tablas `prescription_items` y `prescriptions` y los dos enums.
