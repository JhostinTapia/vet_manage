## ADDED Requirements

### Requirement: Procedure type status changes audited
When a Procedure Type changes status, the system SHALL create, in the same transaction as the update, an audit record with the authenticated user as actor, the action «Inactivar» or «Activar», the module «Tipos de procedimiento», the affected record with the type's name, `previousValue` `{ "status": "Activo" }` and `newValue` `{ "status": "Inactivo" }` (or the reverse when activating). Repeated status changes and rejected requests SHALL NOT create audit records.

#### Scenario: Positive - inactivation recorded
- **WHEN** an Administrator inactivates "Cirugía"
- **THEN** an audit record is created with the Administrator as user, action «Inactivar», module «Tipos de procedimiento», affected record "Cirugía" and the transition Activo → Inactivo

#### Scenario: Positive - activation recorded
- **WHEN** a Veterinary Technician activates "Cirugía"
- **THEN** an audit record is created with the technician as user, action «Activar», module «Tipos de procedimiento», affected record "Cirugía" and the transition Inactivo → Activo

#### Scenario: Negative - no record without a change
- **WHEN** the type already has the requested state or the request is rejected
- **THEN** no audit record is created

#### Scenario: Negative - audit write fails
- **WHEN** the audit record cannot be written
- **THEN** the type keeps its previous status
