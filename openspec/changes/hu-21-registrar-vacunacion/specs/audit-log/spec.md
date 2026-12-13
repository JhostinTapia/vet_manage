## ADDED Requirements

### Requirement: Vaccination registration audited
The shared audit catalog SHALL include the module "Vacunaciones" (`AUDIT_MODULES.vaccinations`). When a vaccination is registered, the system SHALL create, in the same transaction, an audit record with the authenticated user as actor, the action "Registrar", the module "Vacunaciones" and the affected record "<vaccine> - <patient name> (<patient code>)". Rejected registrations SHALL NOT create audit records.

#### Scenario: Positive - vaccination registered
- **WHEN** a Veterinary Technician registers the vaccine "Rabia" for "Firulais (PAC-000001)"
- **THEN** an audit record is created with the Technician as user, role "Técnico Veterinario", action "Registrar", module "Vacunaciones" and affected record "Rabia - Firulais (PAC-000001)"

#### Scenario: Negative - rejected registration
- **WHEN** the registration is rejected by a validation, a permission or the patient status
- **THEN** no audit record is created

#### Scenario: Negative - audit write fails
- **WHEN** the audit record cannot be written
- **THEN** the vaccination is not stored
