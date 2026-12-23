## Why

HU-30 ya registra la atención clínica de una cita y dejó reservado el botón «Crear Receta» sin lógica. Falta que el veterinario pueda armar la receta médica durante la atención: agregar, editar y retirar medicamentos y guardarla asociada al paciente y a la atención, con el usuario y la fecha/hora de emisión. HU-36 (PDF) y HU-35 (consulta) dependen de esta receta.

## What Changes

- Agregar la receta médica (HU-34, Módulo 1 – Historial Clínico, RF-27 a RF-30, actor: Veterinario), una por cita, con sus medicamentos.
- Cada medicamento tiene: nombre, presentación, concentración (opcional), dosis con unidad de medida, vía de administración, frecuencia y duración del tratamiento.
- La receta guarda indicaciones generales y observaciones opcionales (máximo 100 caracteres cada una), el veterinario que la emitió, la fecha/hora de emisión (`DD-MM-AAAA HH:mm`) y quién/cuándo la actualizó.
- Agregar, editar y retirar medicamentos se hace en el listado de la receta en elaboración; «Guardar receta médica» guarda la receta completa y reemplaza el listado anterior.
- La receta solo se puede editar mientras la cita está `EN_CURSO` y sin atención guardada. Con la atención guardada (cita `FINALIZADA`) se muestra en solo lectura y la API rechaza cambios.
- Exponer `GET` y `PUT /scheduling/appointments/:id/prescription` con los permisos `prescriptions:read` y `prescriptions:manage`.
- Reemplazar el espacio reservado «Receta (HU-34)» de la pantalla de atención clínica por el modal de receta.

## Capabilities

### New Capabilities
- `prescription-management`: Registro, edición y retiro de medicamentos de la receta de la atención clínica, con bloqueo de edición al finalizar la atención.

### Modified Capabilities
- Ninguna. La pantalla de atención clínica (HU-30) solo cambia el espacio reservado por el modal.

## Impact

- **API (NestJS/Prisma)**: nuevo `prisma/schema/prescriptions.prisma` con `Prescription`, `PrescriptionItem` y los enums `MedicationDoseUnit` y `AdministrationRoute`; relaciones inversas en `Cita`, `Patient` y `User`; migración `20261217120000_add_prescriptions`; nuevo módulo `modules/prescriptions` (repositorio, reglas, dos servicios, DTO y controlador); una línea en `app.module.ts`.
- **Frontend (React/Vite)**: nuevo dominio `modules/prescriptions` (tipos, reglas, servicio API y `PrescriptionModal`); `clinical-attention-page.tsx` abre el modal desde «Crear Receta» / «Ver Receta».
- **Dependencias**: HU-30 (atención clínica y estados de la cita). HU-35 y HU-36 reutilizarán `GET /scheduling/appointments/:id/prescription` y las etiquetas de unidades y vías.
- **Fuera de alcance**: consulta desde el historial clínico (HU-35), PDF (HU-36) y corrección de la atención (HU-32).
