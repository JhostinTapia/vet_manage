## ADDED Requirements

### Requirement: Acción Inactivar visible por permiso y estado
The patients UI SHALL display the `"Inactivar"` action in the patient summary panel only when the authenticated user has the `pets:inactivate` permission and the patient status is `ACTIVE`. It SHALL NOT display `"Inactivar"` for `INACTIVE` or `DEACTIVATED` patients, nor when the user lacks `pets:inactivate`. The table rows SHALL NOT render status action buttons.

#### Scenario: Acción visible para Recepcionista/Gerente con permiso
- **WHEN** a user with `pets:inactivate` opens the summary panel of an `ACTIVE` patient
- **THEN** the panel shows the `"Inactivar"` action
- **AND** the summary panels of `INACTIVE` and `DEACTIVATED` patients do not show `"Inactivar"`

#### Scenario: Acción oculta sin permiso
- **WHEN** a user without `pets:inactivate` opens the summary panel of an `ACTIVE` patient
- **THEN** no `"Inactivar"` action is rendered

### Requirement: Confirmación antes de inactivar paciente
Before calling the backend to inactivate a patient, the UI SHALL open a confirmation dialog showing the patient's identity, the `Activo → Inactivo` transition, and the consequence that the patient cannot be selected in new appointments while inactive. The dialog SHALL have `"Confirmar"` and `"Cancelar"` actions.

#### Scenario: Confirmar inactivación
- **WHEN** the user clicks `"Inactivar"` on an `ACTIVE` patient and confirms the dialog
- **THEN** the UI calls `PATCH /api/v1/pets/:patientId/inactivate`
- **AND** updates the patient status to `INACTIVE` in the visible list/detail without requiring a full manual page reload
- **AND** shows a success toast with `"Paciente inactivado exitosamente"`

#### Scenario: Cancelar inactivación
- **WHEN** the user clicks `"Inactivar"` and then clicks `"Cancelar"` or closes the dialog
- **THEN** no API request is sent
- **AND** the patient remains `ACTIVE`

### Requirement: Mostrar errores de inactivación
When the inactivation request fails, the UI SHALL show the backend error message to the user and keep the previous patient status.

#### Scenario: Error por citas futuras pendientes
- **WHEN** the API rejects inactivation with an error indicating future pending appointments
- **THEN** the UI displays that backend error message
- **AND** the patient remains `ACTIVE`

#### Scenario: Error genérico de API
- **WHEN** the API rejects inactivation with any other error
- **THEN** the UI displays the backend error message in an error toast/alert consistent with existing patient UI patterns
- **AND** the patient remains `ACTIVE`