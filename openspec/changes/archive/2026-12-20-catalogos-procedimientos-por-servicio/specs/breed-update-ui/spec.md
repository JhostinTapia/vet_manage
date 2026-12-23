## MODIFIED Requirements

### Requirement: Permission-gated edit action in BreedsPage
The breeds table SHALL display registered breeds with their associated species and status, and a `"Ver"` action that opens the breed detail panel. The panel SHALL show an `"Editar datos"` action only when the authenticated user has the `breeds:update` permission.

#### Scenario: Edit action visible with breeds:update permission
- **WHEN** a Veterinarian with `breeds:update` views the breeds table and opens a breed
- **THEN** each row displays its name, associated species, status badge and `"Ver"`
- **AND** the panel footer displays `"Editar datos"`

#### Scenario: Edit action hidden without breeds:update permission
- **WHEN** a user with `breeds:read` but without `breeds:update` opens the detail panel of a breed
- **THEN** no `"Editar datos"` action is rendered
