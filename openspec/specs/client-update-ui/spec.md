# client-update-ui Specification

## Purpose

Edición de un cliente desde el listado de clientes (HU-02): acción «Editar» según el permiso y el estado, formulario con el tipo y el número de identificación en solo lectura, validación antes de guardar y toast de éxito.

## Requirements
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

### Requirement: Formulario de edición con los datos actuales
Al elegir «Editar», la pantalla SHALL abrir un formulario con los datos actuales del cliente: tipo y número de identificación, primer nombre, primer apellido, correo, código de país con teléfono y dirección. El tipo y el número de identificación MUST mostrarse deshabilitados y en solo lectura, sea Cédula o RUC. Si el cliente no tiene código de país registrado, el formulario MUST mostrar `+593`.

#### Scenario: Apertura del formulario
- **WHEN** el usuario elige «Editar» en el cliente «Carlos Pérez»
- **THEN** se abre el formulario con los datos actuales de Carlos
- **AND** los campos de tipo y número de identificación están deshabilitados y no permiten cambios
- **AND** el código de país muestra el valor registrado y se puede cambiar

#### Scenario: Correo bloqueado de un cliente que también es personal
- **WHEN** el usuario edita un cliente cuya persona también tiene un rol del personal
- **THEN** el campo de correo se muestra deshabilitado con un aviso de que solo el Administrador puede cambiarlo

### Requirement: Validar el formulario antes de guardar
El formulario SHALL validar en el navegador los mismos campos y mensajes que el registro de clientes antes de llamar a la API, y MUST resaltar cada campo rechazado.

#### Scenario: Campos obligatorios vacíos
- **WHEN** el usuario borra el primer nombre, el código de país o el teléfono y presiona «Guardar Cambios»
- **THEN** no se llama a la API
- **AND** se resaltan los campos vacíos y se muestra `"Por favor, complete todos los campos obligatorios"`

#### Scenario: Solo falta la dirección
- **WHEN** el usuario borra la dirección y presiona «Guardar Cambios»
- **THEN** no se llama a la API y se resalta la dirección con `"La dirección es obligatoria"`

#### Scenario: Correo inválido
- **WHEN** el usuario escribe el correo `"carlos@"` y presiona «Guardar Cambios»
- **THEN** no se llama a la API y se resalta el campo con `"Por favor, ingrese un correo electrónico válido"`

#### Scenario: Código de país o teléfono inválido
- **WHEN** el usuario escribe un teléfono de menos de 7 dígitos o un código de país sin dígitos y presiona «Guardar Cambios»
- **THEN** no se llama a la API y se resaltan los campos incorrectos con `"Por favor, ingrese un teléfono de contacto válido"`

#### Scenario: Primer nombre o primer apellido de menos de 3 caracteres (CP-178)
- **WHEN** el usuario escribe el primer nombre `"Al"` o el primer apellido `"Li"` y presiona «Guardar Cambios»
- **THEN** no se llama a la API y se resalta el campo con `"El primer nombre y el primer apellido deben tener entre 3 y 100 caracteres"`

#### Scenario: La API rechaza el correo
- **WHEN** la API responde que el correo ya se encuentra registrado
- **THEN** el formulario sigue abierto, resalta el correo y muestra el mensaje de la API

### Requirement: Guardar y cancelar la edición
Al guardar con éxito, la pantalla SHALL cerrar el formulario, mostrar `"Datos actualizados correctamente"` y reflejar los datos nuevos en el listado sin recargar la página. Al cancelar, MUST cerrar el formulario sin llamar a la API y conservar los datos anteriores.

#### Scenario: Guardado exitoso
- **WHEN** el usuario cambia el teléfono y presiona «Guardar Cambios»
- **THEN** el formulario se cierra, se muestra `"Datos actualizados correctamente"` y el listado muestra los datos nuevos

#### Scenario: Cancelar la edición
- **WHEN** el usuario cambia el teléfono sin guardar y presiona «Cancelar»
- **THEN** el formulario se cierra sin llamar a la API y el listado conserva los datos anteriores

#### Scenario: Guardado en curso
- **WHEN** la API todavía no responde
- **THEN** los botones «Guardar Cambios» y «Cancelar» quedan deshabilitados para evitar un doble envío

