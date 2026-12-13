## ADDED Requirements

### Requirement: Patient update audited
When a patient update changes at least one field, the system SHALL create, in the same transaction, an audit record with the authenticated user as actor, the action "Actualizar", the module "Pacientes", the affected record "<name> (<code>)", and `previousValue` and `newValue` containing only the modified fields (species and breed by name, dates as `DD-MM-AAAA`). Rejected updates and updates without changes SHALL NOT create audit records.

#### Scenario: Positive - weight changed
- **WHEN** a Veterinarian changes the weight of "Firulais (PAC-000001)" from 10 to 12.5
- **THEN** an audit record is created with action "Actualizar", module "Pacientes", affected record "Firulais (PAC-000001)", `previousValue` `{ "weightKg": 10 }` and `newValue` `{ "weightKg": 12.5 }`

#### Scenario: Negative - rejected or unchanged update
- **WHEN** the update is rejected by a validation or does not change any field
- **THEN** no audit record is created

#### Scenario: Negative - audit write fails
- **WHEN** the audit record cannot be written
- **THEN** the patient update is not stored
