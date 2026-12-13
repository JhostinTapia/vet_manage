## ADDED Requirements

### Requirement: Inactivate a procedure type
The system SHALL expose `PATCH /api/v1/procedure-types/:id/inactivate`, `PATCH /api/v1/procedure-types/:id/activate` and `PATCH /api/v1/procedure-types/:id/status`, protected by the permission `procedure-types:inactivate`, to change the `isActive` flag of a Procedure Type. On success it SHALL answer HTTP `200` with the updated type and the message «Tipo de procedimiento inactivado correctamente» or «Tipo de procedimiento activado correctamente». No other data SHALL change.

#### Scenario: Positive - successful inactivation
- **WHEN** an Administrator inactivates the active type "Cirugía"
- **THEN** the type's `isActive` becomes `false`, the system answers `200` with «Tipo de procedimiento inactivado correctamente» and the name, description and timestamps of creation stay the same

#### Scenario: Positive - successful reactivation
- **WHEN** a Veterinary Technician activates the inactive type "Cirugía"
- **THEN** the type's `isActive` becomes `true`, the system answers `200` with «Tipo de procedimiento activado correctamente» and the type is available again in `GET /procedure-types/active`

#### Scenario: Positive - status endpoint
- **WHEN** a client sends `PATCH /procedure-types/:id/status` with `{ "isActive": false }`
- **THEN** the system behaves like `/inactivate` and returns the updated type

### Requirement: Prevent repeating the same status
The system SHALL reject a status change when the type already has the requested state.

#### Scenario: Negative - already inactive
- **WHEN** the user tries to inactivate a type whose `isActive` is already `false`
- **THEN** the system answers `409` with «El tipo de procedimiento ya está inactivo», does not write and does not audit

#### Scenario: Negative - already active
- **WHEN** the user tries to activate a type whose `isActive` is already `true`
- **THEN** the system answers `409` with «El tipo de procedimiento ya está activo», does not write and does not audit

#### Scenario: Negative - not found or invalid id
- **WHEN** the type does not exist or the id is not a UUID
- **THEN** the system answers `404` with «Tipo de procedimiento no encontrado» or `400` respectively

### Requirement: Inactive types excluded from new procedures
The system SHALL keep inactive types out of the procedure creation form. `GET /procedure-types/active` SHALL return only types with `isActive = true`, and `GET /procedure-types` SHALL still list all types for management.

#### Scenario: Positive - inactive type not selectable
- **WHEN** a type is inactive and the user opens the «Nuevo procedimiento» form
- **THEN** the inactive type does not appear in the type dropdown

#### Scenario: Positive - historical procedure keeps its type
- **WHEN** a type with existing procedures is inactivated and a procedure or clinical history is queried
- **THEN** the procedure still shows its original type and no data is deleted or modified

### Requirement: Inactivation permission by role
Only users with `procedure-types:inactivate` (Administrator, Manager, Veterinarian and Veterinary Technician) SHALL change the status of procedure types.

#### Scenario: Negative - role without permission
- **WHEN** a user without `procedure-types:inactivate` sends the status change
- **THEN** the system answers `403` and the status does not change

#### Scenario: Negative - no session
- **WHEN** the request has no valid session
- **THEN** the system answers `401`
