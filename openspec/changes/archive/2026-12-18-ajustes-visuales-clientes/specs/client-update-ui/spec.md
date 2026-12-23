## MODIFIED Requirements

### Requirement: Acción «Editar» en el listado de clientes
El panel de detalle del cliente SHALL mostrar la acción «Editar» cuando el cliente no esté dado de baja, solo a los usuarios con el permiso `clients:update`. Al elegirla, el panel MUST cambiar a modo edición con el formulario del cliente, en lugar de abrir un modal aparte.

#### Scenario: Usuario con permiso
- **WHEN** una Recepcionista abre el detalle de un cliente `ACTIVE` o `INACTIVE`
- **THEN** el panel muestra la acción «Editar»

#### Scenario: Cliente dado de baja
- **WHEN** el usuario abre el detalle de un cliente `DEACTIVATED`
- **THEN** el panel no muestra la acción «Editar»

#### Scenario: Usuario sin permiso
- **WHEN** un Técnico Veterinario abre el detalle de cualquier cliente
- **THEN** el panel no muestra la acción «Editar»

#### Scenario: Edición dentro del panel
- **WHEN** el usuario elige «Editar» en el panel
- **THEN** el panel muestra el formulario con los datos actuales y los botones «Cancelar» y «Guardar Cambios»
- **AND** «Cancelar» vuelve al detalle sin llamar a la API
