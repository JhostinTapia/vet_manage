## MODIFIED Requirements

### Requirement: Permission-gated Activar action in clients table
The clients management page (`ClientsPage`) SHALL display an `"Activar"` action in the client detail panel only for `INACTIVE` clients when the authenticated user has the `clients:activate` permission. It SHALL NOT display `"Activar"` for `ACTIVE` or `DEACTIVATED` clients, nor when the user lacks `clients:activate`. The table rows SHALL NOT render status action buttons.

#### Scenario: Activar action visible only for inactive clients with permission
- **WHEN** a user with `clients:activate` opens the detail panel of an `INACTIVE` client
- **THEN** the panel shows the `"Activar"` button
- **AND** the detail panels of `ACTIVE` and `DEACTIVATED` clients do not show `"Activar"`

#### Scenario: Activar action hidden without permission
- **WHEN** a user without `clients:activate` opens the detail panel of an `INACTIVE` client
- **THEN** no `"Activar"` button is rendered

#### Scenario: Deactivated client shows no status action
- **WHEN** a user with `clients:activate` and `clients:inactivate` opens the detail panel of a `DEACTIVATED` client
- **THEN** the panel shows neither `"Activar"` nor `"Inactivar"`
