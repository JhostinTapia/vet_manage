## ADDED Requirements

### Requirement: Deactivate action visible by permission and status
The `/pets` patient detail/ficha SHALL show the "Dar de baja" action only when the user has `pets:deactivate` and the patient status is `Activo` or `Inactivo`.

#### Scenario: Positive - Manager or Veterinarian sees action
- **WHEN** an authorized Manager or Veterinarian opens the ficha of an `ACTIVE` or `INACTIVE` patient
- **THEN** the "Dar de baja" action is visible

#### Scenario: Negative - Receptionist or Veterinary Technician
- **WHEN** a Receptionist or Veterinary Technician opens a patient ficha
- **THEN** the "Dar de baja" action is not shown

#### Scenario: Negative - deactivated patient
- **WHEN** patient status is `De baja`
- **THEN** no "Dar de baja" action is shown and no reactivation/edit action is introduced by this change

### Requirement: Confirmation modal requires reason
Selecting "Dar de baja" SHALL open a confirmation modal with patient identity, transition to `De baja`, definitive warning, mandatory reason input, 500-char counter, "Cancelar" and "Confirmar baja".

#### Scenario: Negative - confirm without reason
- **WHEN** user confirms with empty or blank reason
- **THEN** UI shows reason-required validation and sends no request

#### Scenario: Positive - cancel
- **WHEN** user clicks "Cancelar", closes modal, or presses Escape
- **THEN** no request is sent and patient state remains unchanged

#### Scenario: Positive - successful deactivation
- **WHEN** API deactivation succeeds
- **THEN** modal closes, patient shows `De baja` badge, and success message "Paciente dado de baja exitosamente" is shown

#### Scenario: Negative - future appointment conflict
- **WHEN** API rejects deactivation due to future pending appointments
- **THEN** modal shows the API error and patient remains unchanged

### Requirement: Deactivated patient ficha is read-only
The ficha for a `DEACTIVATED` patient SHALL show deactivation date, responsible user, reason, and patient data in read-only mode.

#### Scenario: Positive - view deactivated patient
- **WHEN** an authorized user opens a `DEACTIVATED` patient ficha
- **THEN** deactivation metadata is visible and no mutation action is available

### Requirement: Clinical history is read-only for deactivated patients
The clinical history entry point SHALL remain accessible for deactivated patients with read permission, but creation/correction actions SHALL be unavailable.

#### Scenario: Positive - Technician or Veterinarian views deactivated patient history
- **WHEN** a user with `medical-history:read` opens clinical history for a `DEACTIVATED` patient
- **THEN** existing records are displayed in read-only mode

#### Scenario: Negative - no registration/correction
- **WHEN** patient is `DEACTIVATED`
- **THEN** "Registrar historia clínica" / correction controls are hidden or disabled

### Requirement: Deactivated patients excluded from new appointment selection
Patient selectors for new appointments SHALL not offer `DEACTIVATED` patients.

#### Scenario: Negative - scheduling selection
- **WHEN** user searches/selects patient for a new appointment
- **THEN** `DEACTIVATED` patients are not selectable
