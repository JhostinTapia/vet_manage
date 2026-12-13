## ADDED Requirements

### Requirement: Patient activation audited
When a patient changes from `INACTIVE` to `ACTIVE`, the system SHALL create, in the same transaction, an audit record with the authenticated user as actor, the action "Activar", the module "Pacientes", the affected record "<name> (<code>)", `previousValue` `{ "status": "Inactivo" }` and `newValue` `{ "status": "Activo" }`. The record's date and user are the date and user of the activation. Activations of already active patients and rejected activations SHALL NOT create audit records.

#### Scenario: Positive - activation recorded
- **WHEN** a Manager activates "Nube Inactiva (PAC-000011)"
- **THEN** an audit record is created with the Manager as user, role "Gerente", action "Activar", module "Pacientes", affected record "Nube Inactiva (PAC-000011)" and the transition Inactivo → Activo

#### Scenario: Negative - no record without a change
- **WHEN** the patient was already active or the activation is rejected
- **THEN** no audit record is created

#### Scenario: Negative - audit write fails
- **WHEN** the audit record cannot be written
- **THEN** the patient stays `INACTIVE`
