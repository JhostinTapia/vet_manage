## Why

HU-34 ya guarda la receta médica de la atención clínica. Falta que el veterinario pueda entregarla al propietario: generar un PDF con los datos de la receta, del paciente, del propietario y del veterinario, listo para descargar o imprimir. La receta solo debe imprimirse cuando está completa.

## What Changes

- Generar la receta médica en PDF (HU-36, Módulo 1 – Historial Clínico, RF-32, actor: Veterinario) desde la receta guardada.
- El PDF lleva el logo de VetManage y la sucursal de la cita, la fecha de emisión y el número de cita, los datos del paciente (nombre, código, especie y raza, sexo, edad, peso), del propietario (nombre, identificación, teléfono, dirección) y del veterinario responsable. También lleva los medicamentos (presentación, concentración, dosis, vía, frecuencia y duración), las indicaciones generales, las observaciones y la firma del veterinario.
- Exponer `GET /scheduling/appointments/:id/prescription/pdf` con el permiso `prescriptions:export`. La respuesta es `application/pdf` como descarga (`receta-<código del paciente>-<AAAAMMDD>.pdf`).
- Bloquear con 422 y el mensaje "La receta debe tener al menos un medicamento y sus instrucciones completas para generar el PDF" cuando no hay receta guardada, no tiene medicamentos o algún medicamento tiene instrucciones incompletas.
- Agregar el botón «Generar PDF» al modal de receta, visible con `prescriptions:export`.

## Capabilities

### New Capabilities
- `prescription-pdf`: Generación y descarga de la receta médica guardada en PDF.

### Modified Capabilities
- Ninguna. El modal de receta (HU-34) solo suma el botón «Generar PDF».

## Impact

- **API (NestJS)**:
  - Dependencias `pdfkit` y `@types/pdfkit`.
  - Logo en `modules/prescriptions/assets/vetmanage-logo.jpeg`, copiado a `dist` por `nest-cli.json`.
  - `findForPdf` en el repositorio.
  - `prescription-pdf.ts` (diseño del documento) y `GeneratePrescriptionPdfService`.
  - Ruta `pdf` en el controlador de recetas.
- **Frontend (React/Vite)**:
  - `getBlob` en `infrastructure/api/http-client.ts` (archivo compartido).
  - `prescriptionsApi.downloadPdf`.
  - Reglas `isPrintable` y `prescriptionFileName`.
  - Botón «Generar PDF» en `PrescriptionModal`.
- **Dependencias**: HU-34 (receta y modal). Sin cambios en la base de datos.
- **Fuera de alcance**: consulta de recetas desde el historial clínico (HU-35), envío por correo y firma digital.
