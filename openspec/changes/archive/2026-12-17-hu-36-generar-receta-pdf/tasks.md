## 1. Backend

- [x] 1.1 Instalar `pdfkit` y `@types/pdfkit`; copiar el logo de VetManage a `modules/prescriptions/assets` y configurar `nest-cli.json` para llevarlo a `dist`.
- [x] 1.2 Consulta `findForPdf` con sucursal, paciente (especie, raza), propietario y receta.
- [x] 1.3 `prescription-pdf.ts`: diseño del PDF con logo, datos, tabla paginada, indicaciones, firma y pie; pruebas unitarias.
- [x] 1.4 `GeneratePrescriptionPdfService`: validación de receta completa (422), 404, edad, etiquetas y nombre de archivo; pruebas unitarias.
- [x] 1.5 Ruta `GET /scheduling/appointments/:id/prescription/pdf` con `prescriptions:export`; pruebas e2e HTTP (200, 422, 403).

## 2. Frontend

- [x] 2.1 `getBlob` en el cliente HTTP y `prescriptionsApi.downloadPdf`.
- [x] 2.2 Reglas `isPrintable` y `prescriptionFileName` con pruebas.
- [x] 2.3 Botón «Generar PDF» en `PrescriptionModal` (descarga, receta incompleta, cambios sin guardar, error de API, sin permiso) con pruebas.

## 3. Verificación

- [x] 3.1 Suites unitarias de API y frontend, e2e de recetas, lint y chequeo de tipos.
- [x] 3.2 Revisión visual del PDF generado (una página y una receta larga de varias páginas).
- [ ] 3.3 Prueba manual en la UI: guardar una receta y descargar su PDF.
