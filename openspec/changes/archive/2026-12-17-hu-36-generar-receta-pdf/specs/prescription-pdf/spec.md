## ADDED Requirements

### Requirement: Generar la receta médica en PDF
The system SHALL allow a Veterinarian with `prescriptions:export` to generate the saved prescription of an appointment as a PDF document. The PDF MUST include the VetManage logo, the issue date (`DD-MM-AAAA HH:mm`), the patient data, the owner, the responsible veterinarian, and the medications with presentation, dose, route, frequency and duration, plus the general indications and observations.

#### Scenario: Generar receta médica en PDF
- **WHEN** the Veterinarian is viewing a saved prescription and selects "Generar PDF"
- **THEN** the system generates a PDF with the date, patient data, owner, veterinarian and the medications (presentation, dose, frequency) and indications, and starts its download

#### Scenario: Validar receta incompleta
- **WHEN** the Veterinarian tries to generate the PDF of an empty prescription, of an unsaved prescription, or of one with a medication with incomplete instructions
- **THEN** the system blocks the generation and shows "La receta debe tener al menos un medicamento y sus instrucciones completas para generar el PDF"

#### Scenario: Cambios sin guardar
- **WHEN** the Veterinarian selects "Generar PDF" while the prescription has unsaved changes
- **THEN** the system does not generate the PDF and shows "Guarde los cambios de la receta antes de generar el PDF"

### Requirement: Restringir la generación del PDF
The system SHALL expose `GET /scheduling/appointments/:id/prescription/pdf` only to users with `prescriptions:export`, and SHALL hide the "Generar PDF" button from users without it.

#### Scenario: Usuario sin permiso de exportación
- **WHEN** a user without `prescriptions:export` requests the prescription PDF
- **THEN** the API responds 403 and the prescription modal does not show "Generar PDF"
