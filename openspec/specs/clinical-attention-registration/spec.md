## ADDED Requirements

### Requirement: Abrir atención clínica solo para cita confirmada
The system SHALL allow a Veterinarian to open the clinical attention flow only for an appointment in `CONFIRMADA` status. When the attention is opened, the system SHALL automatically transition the appointment to `EN_CURSO` and record the status change in `CambioEstadoCita`.

#### Scenario: Abrir atención desde cita confirmada
- **WHEN** an authenticated Veterinarian opens the clinical attention for an appointment whose status is `CONFIRMADA` and the patient and client are active
- **THEN** the system changes the appointment status to `EN_CURSO`, records the status change, and shows the clinical attention form with appointment, patient, client, and clinical-history context

#### Scenario: Intentar abrir atención con estado no válido
- **WHEN** an authenticated Veterinarian attempts to open clinical attention for an appointment in `PROGRAMADA`, `CANCELADA`, `NO_ASISTIO`, `FINALIZADA`, or `EN_CURSO`
- **THEN** the system blocks the action and returns/shows the message "Solo se puede registrar atención de una cita en estado 'En Curso'"

### Requirement: Registrar atención clínica con datos válidos
The system SHALL allow an authenticated Veterinarian to save a clinical attention for an appointment in `EN_CURSO` with valid data. The record MUST store reason for visit, diagnosis, optional observations, authenticated user, automatic date/time, and associations to appointment, patient, client, and clinical history.

#### Scenario: Guardar atención clínica con datos válidos
- **WHEN** the Veterinarian saves a clinical attention for an `EN_CURSO` appointment with active patient and active client, reason "Malestar desde ayer", diagnosis "Gastroenteritis aguda probable", and empty observations
- **THEN** the system stores the clinical attention associated to the appointment, patient, client, and clinical history, records the authenticated user and automatic date/time (`DD-MM-AAAA HH:mm`), changes the appointment to `FINALIZADA`, and shows "Atención clínica registrada exitosamente"

#### Scenario: Guardar diagnóstico registrado antes del guardado final
- **WHEN** the Veterinarian has entered a diagnosis in the diagnosis modal/section for an `EN_CURSO` appointment with active patient and active client and presses "Guardar Atención clínica"
- **THEN** the system persists the diagnosis as part of the saved clinical attention, records the authenticated user and automatic date/time (`DD-MM-AAAA HH:mm`), changes the appointment to `FINALIZADA`, and shows "Atención clínica registrada exitosamente"

### Requirement: Validaciones de campos de atención clínica
The system SHALL validate clinical attention fields before persisting. Reason for visit is required and MUST have 10 to 200 characters. Diagnosis is required and MUST have at most 700 characters. Observations are optional and MUST have at most 200 characters.

#### Scenario: Validar razón de cita vacía
- **WHEN** the Veterinarian attempts to save clinical attention with an empty reason for visit
- **THEN** the system blocks saving and shows "La razón de cita es obligatoria"

#### Scenario: Validar diagnóstico vacío
- **WHEN** the Veterinarian attempts to save clinical attention with an empty diagnosis
- **THEN** the system blocks saving and shows "El diagnóstico es obligatorio"

#### Scenario: Validar límite de palabras en observaciones
- **WHEN** the Veterinarian enters observations with more than 100 words and attempts to save clinical attention
- **THEN** the system shows the error "Máximo 100 palabras" and keeps the clinical attention form with the observations section available after closing the error

#### Scenario: Validar longitud de razón de cita
- **WHEN** the Veterinarian enters a reason for visit with fewer than 10 or more than 200 characters and presses "Guardar Atención Clínica"
- **THEN** the system blocks saving and shows "Limite de caracteres superado en Razón de cita"

### Requirement: Restricciones de estado y elegibilidad
The system SHALL reject clinical attention registration when the appointment, patient, client, or clinical-history preconditions are not met.

#### Scenario: Intentar registrar atención sobre una cita en estado no válido
- **WHEN** the Veterinarian attempts to register a clinical attention for an appointment in `PROGRAMADA`, `CANCELADA`, or `NO_ASISTIO`
- **THEN** the system blocks the action and shows "Solo se puede registrar atención de una cita en estado 'En Curso'"

#### Scenario: Cita ya finalizada con atención registrada
- **WHEN** the Veterinarian attempts to register a new clinical attention for an appointment that is already `FINALIZADA` and has a clinical attention record
- **THEN** the system prevents duplicate registration, offers the "Corregir" option (derived to HU-32), and shows "La cita ya tiene una atención registrada, puede 'Corregir' para modificarla"

#### Scenario: Paciente inactivo
- **WHEN** the Veterinarian attempts to register clinical attention for an inactive patient
- **THEN** the system blocks registration and shows "No es posible registrar atención de un paciente inactivo"

#### Scenario: Cliente inactivo
- **WHEN** the Veterinarian attempts to register clinical attention for an inactive client
- **THEN** the system blocks registration and shows that clinical attention cannot be registered for an inactive client

#### Scenario: Paciente sin historia clínica
- **WHEN** the Veterinarian attempts to open or save clinical attention for a patient that has no registered clinical history
- **THEN** the system blocks the action and indicates that the clinical history must be registered first (HU-29)

### Requirement: Concurrencia y permisos
The system SHALL enforce authorization and concurrency control when registering clinical attention.

#### Scenario: Concurrencia de dos usuarios en la misma cita
- **WHEN** two Veterinarians attempt to save clinical attention for the same appointment at the same time
- **THEN** the system applies a lock so only one request is persisted and the other receives "La atención fue modificada por otro usuario. Recargue la información"

#### Scenario: Usuario sin permiso
- **WHEN** a user without Veterinarian permission attempts to access or submit clinical attention registration
- **THEN** the system does not offer the action or blocks it and shows "No tiene permisos para registrar atenciones clínicas"

### Requirement: Espacios de integración para HU futuras
The clinical attention page SHALL integrate the prescription (HU-34) as a section of the same page. It SHALL remove the old non-functional placeholder modal and active buttons for supplies and attachments, and SHALL render disabled base cards labeled «Próximamente» for Procedimientos (HU-39/41), Archivos (HU-45+) and Insumos utilizados (HU-43/44) so future stories plug directly into the approved layout without opening placeholder dialogs.

#### Scenario: Receta integrada en la página
- **WHEN** the Veterinarian opens the clinical attention of an `EN_CURSO` appointment
- **THEN** the page shows the "Receta médica" section with its medications and actions, without opening a separate modal

#### Scenario: Tarjetas base deshabilitadas para HU futuras
- **WHEN** the Veterinarian opens the clinical attention page
- **THEN** Procedimientos, Archivos and Insumos utilizados appear as disabled placeholder cards with badge «Próximamente» and no modal opens on click
