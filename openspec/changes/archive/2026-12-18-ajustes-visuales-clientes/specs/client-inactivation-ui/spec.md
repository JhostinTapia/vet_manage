## MODIFIED Requirements

### Requirement: Permission-gated Inactivar action in clients table
The clients management page (`ClientsPage`) SHALL display an `"Inactivar"` action in the client detail panel only for `ACTIVE` clients when the authenticated user has the `clients:inactivate` permission. It SHALL NOT display `"Inactivar"` for `INACTIVE` or `DEACTIVATED` clients, nor when the user lacks `clients:inactivate`. The table rows SHALL NOT render status action buttons.

#### Scenario: Inactivar action visible only for active clients with permission
- **WHEN** a user with `clients:inactivate` opens the detail panel of an `ACTIVE` client
- **THEN** the panel shows the `"Inactivar"` button
- **AND** the detail panels of `INACTIVE` and `DEACTIVATED` clients do not show `"Inactivar"`

#### Scenario: Inactivar action hidden without permission
- **WHEN** a user without `clients:inactivate` opens the detail panel of an `ACTIVE` client
- **THEN** no `"Inactivar"` button is rendered
