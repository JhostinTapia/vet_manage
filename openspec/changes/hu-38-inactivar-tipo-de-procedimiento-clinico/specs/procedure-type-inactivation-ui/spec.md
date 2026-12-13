## ADDED Requirements

### Requirement: Status action in the procedure types list
The procedure types list in `/catalogs` SHALL show an «Acciones» column with an «Inactivar» button for active types and an «Activar» button for inactive types. The column SHALL be visible only to users with `procedure-types:inactivate`. Pressing the button SHALL open a confirmation before calling the API.

#### Scenario: Positive - inactivation confirmed
- **WHEN** an Administrator presses «Inactivar» on the active type "Cirugía" and confirms
- **THEN** the row changes to «Inactivo», the message «Tipo de procedimiento inactivado correctamente» is shown and the API receives `PATCH /procedure-types/:id/inactivate`

#### Scenario: Positive - activation confirmed
- **WHEN** a Veterinary Technician presses «Activar» on an inactive type and confirms
- **THEN** the row changes to «Activo», the message «Tipo de procedimiento activado correctamente» is shown and the API receives `PATCH /procedure-types/:id/activate`

#### Scenario: Positive - cancellation
- **WHEN** the user presses «Inactivar» or «Activar» and cancels the confirmation
- **THEN** no request is sent and the type keeps its state

#### Scenario: Negative - role without permission
- **WHEN** a user without `procedure-types:inactivate` opens the procedure types list
- **THEN** the «Acciones» column and the status buttons are not rendered

#### Scenario: Negative - API error
- **WHEN** the API rejects the status change
- **THEN** the row keeps its state and the API message is shown as an error

#### Scenario: Positive - button disabled while saving
- **WHEN** the status request is in progress
- **THEN** the button for that row is disabled until the request finishes
