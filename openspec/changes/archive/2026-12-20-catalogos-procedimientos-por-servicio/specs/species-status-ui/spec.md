## MODIFIED Requirements

### Requirement: Status actions in the species table according to status and permission
The species detail panel SHALL display, for users with `species:change-status`, only an `"Inactivar"` action for an active species and only an `"Activar"` action for an inactive species. It SHALL NOT display either action without that permission, and the table rows SHALL NOT display status actions.

#### Scenario: Actions shown according to the species status
- **WHEN** a Veterinarian opens the detail panel of an active species and then of an inactive species
- **THEN** the active species shows `"Inactivar"` and not `"Activar"`
- **AND** the inactive species shows `"Activar"` and not `"Inactivar"`

#### Scenario: Actions hidden without permission
- **WHEN** a user without `species:change-status` opens the detail panel of a species
- **THEN** no `"Activar"` or `"Inactivar"` action is rendered

#### Scenario: Panel with only the status permission
- **WHEN** a user has `species:change-status` but not `species:update`
- **THEN** the panel footer shows the status action and does not show `"Editar datos"`
