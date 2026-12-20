## MODIFIED Requirements

### Requirement: Acción Inactivar visible por permiso y estado
The patients UI SHALL display the `"Inactivar"` action in the patient summary panel only when the authenticated user has the `pets:inactivate` permission and the patient status is `ACTIVE`. It SHALL NOT display `"Inactivar"` for `INACTIVE` or `DEACTIVATED` patients, nor when the user lacks `pets:inactivate`. The table rows SHALL NOT render status action buttons.

#### Scenario: Acción visible para Recepcionista/Gerente con permiso
- **WHEN** a user with `pets:inactivate` opens the summary panel of an `ACTIVE` patient
- **THEN** the panel shows the `"Inactivar"` action
- **AND** the summary panels of `INACTIVE` and `DEACTIVATED` patients do not show `"Inactivar"`

#### Scenario: Acción oculta sin permiso
- **WHEN** a user without `pets:inactivate` opens the summary panel of an `ACTIVE` patient
- **THEN** no `"Inactivar"` action is rendered
