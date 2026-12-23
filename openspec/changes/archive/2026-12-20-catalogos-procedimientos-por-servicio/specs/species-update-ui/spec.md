## MODIFIED Requirements

### Requirement: Permission-gated edit action in SpeciesPage
The species detail panel SHALL show an `"Editar datos"` action only when the authenticated user has the `species:update` permission. The species table rows SHALL show a `"Ver"` action that opens the panel for users with `species:read`.

#### Scenario: Edit action visible with species:update permission
- **WHEN** a Veterinarian with `species:update` opens the detail panel of a registered species
- **THEN** the panel footer displays `"Editar datos"`

#### Scenario: Edit action hidden without species:update permission
- **WHEN** a user with `species:read` but without `species:update` opens the detail panel
- **THEN** no `"Editar datos"` action is rendered
