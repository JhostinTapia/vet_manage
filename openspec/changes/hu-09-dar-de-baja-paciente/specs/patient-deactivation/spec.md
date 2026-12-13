## ADDED Requirements

### Requirement: Deactivate a patient permanently
The system SHALL allow an authenticated user with `pets:deactivate` permission to change an `ACTIVE` or `INACTIVE` patient to `DEACTIVATED` via `PATCH /api/v1/pets/:patientId/deactivate` with body `{ "reason": string }`. The patient record, clinical history, and related data SHALL be preserved; nothing is physically deleted.

#### Scenario: Positive - deactivate an active patient
- **WHEN** an authorized Manager or Veterinarian sends `PATCH /api/v1/pets/:patientId/deactivate` with a valid reason for an `ACTIVE` patient that has no future `PROGRAMADA` or `CONFIRMADA` appointments
- **THEN** the system changes the patient status to `DEACTIVATED`
- **AND** stores `deactivatedAt`, `deactivatedById`, and trimmed `deactivationReason`
- **AND** returns HTTP 200 with deactivation data and message "Paciente dado de baja exitosamente"

#### Scenario: Positive - deactivate an inactive patient
- **WHEN** an authorized user with `pets:deactivate` deactivates an `INACTIVE` patient with no future pending appointments
- **THEN** the system changes the patient status to `DEACTIVATED` with the same response contract

### Requirement: Reason is mandatory and bounded
The system SHALL reject deactivation when reason is missing, blank after trim, or longer than 500 characters after trim.

#### Scenario: Negative - missing or blank reason
- **WHEN** reason is absent, empty, or whitespace-only
- **THEN** the system returns HTTP 400 with a reason-required validation message
- **AND** patient status and audit state remain unchanged

#### Scenario: Boundary - reason length 1 and 500
- **WHEN** reason has length 1 or 500 after trim
- **THEN** deactivation succeeds

#### Scenario: Negative - reason length 501
- **WHEN** reason has length 501 after trim
- **THEN** the system returns HTTP 400 and does not deactivate the patient

### Requirement: Reject invalid deactivation targets
The system SHALL reject invalid patient ids, missing patients, and already deactivated patients.

#### Scenario: Negative - patient not found
- **WHEN** patientId does not exist
- **THEN** the system returns HTTP 404

#### Scenario: Negative - patient already deactivated
- **WHEN** patient is already `DEACTIVATED`
- **THEN** the system returns HTTP 409 indicating the patient is already deactivated
- **AND** deactivation metadata and audit records are not duplicated

### Requirement: Block deactivation when future appointments exist
The system SHALL prevent patient deactivation when the patient has future appointments with status `PROGRAMADA` or `CONFIRMADA` and `fechaHora >= localNow(now)`.

#### Scenario: Negative - future pending appointment
- **WHEN** an authorized user attempts to deactivate a patient with at least one future `PROGRAMADA` or `CONFIRMADA` appointment
- **THEN** the system returns HTTP 409 with a message indicating pending appointments must be cancelled or reprogrammed before deactivation
- **AND** the patient remains `ACTIVE` or `INACTIVE`

#### Scenario: Positive - past or non-pending appointments do not block
- **WHEN** patient appointments are only past, `CANCELADA`, `FINALIZADA`, or `NO_ASISTIO`
- **THEN** deactivation may proceed if other rules pass

### Requirement: Deactivated patient is read-only in clinical flows
The system SHALL preserve clinical history for `DEACTIVATED` patients and SHALL block mutation flows for those patients.

#### Scenario: Positive - clinical history remains readable
- **WHEN** an authorized user with clinical history read permission requests a deactivated patient's clinical history
- **THEN** the system returns the history in read-only-capable form

#### Scenario: Negative - clinical history registration/correction blocked
- **WHEN** a user attempts to register or correct clinical history for a `DEACTIVATED` patient
- **THEN** the system returns HTTP 409/validation error per contract indicating patient is deactivated
- **AND** no clinical history mutation is persisted

### Requirement: Permission and authentication
The system SHALL require authentication and `pets:deactivate` permission.

#### Scenario: Negative - missing permission
- **WHEN** Receptionist or Veterinary Technician sends the deactivation request
- **THEN** the system returns HTTP 403

#### Scenario: Negative - unauthenticated
- **WHEN** request has no valid session/token
- **THEN** the system returns HTTP 401
