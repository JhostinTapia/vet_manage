## ADDED Requirements

### Requirement: Inactivar un paciente activo
The system SHALL allow an authenticated user with the `pets:inactivate` permission to change an `ACTIVE` patient to `INACTIVE` via `PATCH /api/v1/pets/:patientId/inactivate`, preserving the patient's personal data, clinical history and associations.

#### Scenario: Inactivación exitosa
- **WHEN** an authorized Receptionist or Manager sends `PATCH /api/v1/pets/:patientId/inactivate` for an `ACTIVE` patient with no future appointments in `PROGRAMADA` or `CONFIRMADA` status
- **THEN** the system updates the patient status to `INACTIVE`
- **AND** returns HTTP `200` with `{ id, status: "INACTIVE" }` in the standard success envelope and message `"Paciente inactivado exitosamente"`
- **AND** preserves all patient data and clinical history

### Requirement: Rechazar inactivación con citas futuras pendientes
The system SHALL reject inactivation when the patient has at least one future appointment with status `PROGRAMADA` or `CONFIRMADA`.

#### Scenario: Paciente con citas futuras programadas o confirmadas
- **WHEN** an authorized user attempts to inactivate an `ACTIVE` patient that has one or more future appointments in `PROGRAMADA` or `CONFIRMADA` status
- **THEN** the system returns HTTP `409` with a message indicating that future appointments exist and must be cancelled or rescheduled before inactivation
- **AND** the patient status remains `ACTIVE`
- **AND** no audit record is created

### Requirement: Rechazar objetivos inválidos de inactivación
The system SHALL reject inactivation when the patient id is not a UUID, the patient does not exist, the patient is already `INACTIVE`, or the patient is `DEACTIVATED`.

#### Scenario: Identificador inválido
- **WHEN** an authorized user sends `PATCH /api/v1/pets/not-a-uuid/inactivate`
- **THEN** the system returns HTTP `400`

#### Scenario: Paciente inexistente
- **WHEN** an authorized user sends the inactivation for a non-existent patient UUID
- **THEN** the system returns HTTP `404` with `"Paciente no encontrado"`

#### Scenario: Paciente ya inactivo
- **WHEN** an authorized user attempts to inactivate a patient that is already `INACTIVE`
- **THEN** the system returns HTTP `409` with a message indicating the patient is already inactive
- **AND** no audit record is created

#### Scenario: Paciente dado de baja
- **WHEN** an authorized user attempts to inactivate a patient with status `DEACTIVATED`
- **THEN** the system returns HTTP `409` with a message indicating the patient is deactivated and cannot be inactivated
- **AND** the patient remains `DEACTIVATED`

### Requirement: Permisos en la inactivación de paciente
The system SHALL require authentication and the `pets:inactivate` permission on `PATCH /api/v1/pets/:patientId/inactivate`.

#### Scenario: Usuario sin permiso
- **WHEN** an authenticated user without `pets:inactivate` (for example Veterinarian or Veterinary Technician) sends the inactivation request
- **THEN** the system returns HTTP `403` with `"No tiene permisos para realizar esta acción"`
- **AND** the patient status does not change

#### Scenario: Solicitud sin sesión
- **WHEN** a request without a valid token is sent to `PATCH /api/v1/pets/:patientId/inactivate`
- **THEN** the system returns HTTP `401`

### Requirement: Conservar consulta de pacientes inactivos
The system SHALL allow authorized users to consult `INACTIVE` patients and their clinical history, while keeping them unavailable for new transactions that require an active patient.

#### Scenario: Consultar paciente inactivo
- **WHEN** an authorized user queries the patient list or patient details for an `INACTIVE` patient
- **THEN** the system returns the patient's stored information and status `INACTIVE`
- **AND** the patient's clinical history remains available for consultation by authorized roles