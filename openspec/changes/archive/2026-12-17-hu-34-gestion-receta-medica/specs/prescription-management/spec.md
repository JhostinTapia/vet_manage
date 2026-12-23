## ADDED Requirements

### Requirement: Registrar la receta médica de la atención clínica
The system SHALL allow a Veterinarian with `prescriptions:manage` to save the prescription of the clinical attention of an appointment in `EN_CURSO`. The prescription MUST be associated to the appointment (and therefore to its clinical attention) and to the patient, and MUST record the authenticated user as responsible veterinarian and the issue date/time (`DD-MM-AAAA HH:mm`).

#### Scenario: Registrar la receta médica asociada a la atención
- **WHEN** the Veterinarian has added the medications, optionally entered general indications and observations (max. 100 characters each), and presses "Guardar receta médica"
- **THEN** the system stores the complete prescription associated to the patient and the appointment's clinical attention, records the user and the date/time automatically, and shows "Receta médica guardada exitosamente"

#### Scenario: Guardar una receta sin medicamentos
- **WHEN** the Veterinarian presses "Guardar receta médica" with an empty medication list
- **THEN** the system blocks saving and shows "Agregue al menos un medicamento a la receta"

### Requirement: Agregar, modificar y retirar medicamentos
The system SHALL let the Veterinarian add, edit and remove medications of a prescription in progress. Each medication MUST have name, presentation, optional concentration, dose with unit of measure, administration route, frequency and treatment duration.

#### Scenario: Agregar un medicamento a la receta
- **WHEN** the Veterinarian, in the prescription section of an active clinical attention, enters the required medication data and presses "Agregar"
- **THEN** the system includes the medication in the current prescription list and shows the issue date and the responsible veterinarian

#### Scenario: Modificar un medicamento antes de finalizar
- **WHEN** the Veterinarian selects "Editar" on a listed medication, changes its data and presses "Actualizar"
- **THEN** the system reflects the changes in the prescription list

#### Scenario: Retirar un medicamento
- **WHEN** the Veterinarian selects "Retirar" on one of several listed medications and confirms
- **THEN** the system removes only that medication and keeps the others intact

#### Scenario: Validar datos del medicamento
- **WHEN** the Veterinarian tries to add a medication with missing or invalid data
- **THEN** the system blocks it and shows the field message, e.g. "El nombre del medicamento es obligatorio", "La dosis debe ser un número mayor a cero con máximo 2 decimales", "Seleccione la unidad de medida de la dosis" or "Seleccione la vía de administración"

### Requirement: Editar la receta solo con la atención en curso
The system SHALL allow updating the prescription (medications, general indications and observations) only while the appointment is `EN_CURSO` and its clinical attention has not been saved. Otherwise the prescription MUST be read-only.

#### Scenario: Modificar receta con atención "En curso"
- **WHEN** the Veterinarian opens the prescription of an appointment in `EN_CURSO`
- **THEN** the system allows updating name, presentation, concentration, dose, route, frequency, duration, general indications and observations, and reflects the changes in the modified prescription

#### Scenario: Intentar modificar receta con atención finalizada
- **WHEN** the Veterinarian opens or tries to save the prescription of an appointment whose clinical attention is "Finalizada"
- **THEN** the system shows the prescription in read-only mode and rejects any change with "La receta no se puede modificar porque la atención clínica está finalizada"

#### Scenario: Usuario sin permiso
- **WHEN** a user without `prescriptions:manage` tries to save a prescription, or without `prescriptions:read` tries to view it
- **THEN** the system denies the request with 403
