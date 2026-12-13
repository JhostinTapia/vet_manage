# user-update-ui Specification

## Purpose

Edición de los datos de un usuario desde la pantalla de usuarios (HU-53): modal de edición y ficha de solo lectura para los dados de baja, teléfono obligatorio con código de país (+593 por defecto), límites de longitud, validación antes de llamar a la API y mensajes en toasts.

## Requirements
### Requirement: Acciones «Editar» y «Ver datos» en el listado de usuarios
La pantalla de usuarios SHALL mostrar la acción «Editar» a quien tenga el permiso `users:update`, en los usuarios `ACTIVE` o `INACTIVE`. En los usuarios `DEACTIVATED` SHALL mostrar en su lugar la acción «Ver datos».

#### Scenario: Administrador en el listado
- **WHEN** el Administrador abre el listado de usuarios
- **THEN** cada usuario activo o inactivo muestra «Editar»
- **AND** cada usuario dado de baja muestra «Ver datos» y no muestra «Editar»

#### Scenario: Usuario sin permiso
- **WHEN** un usuario sin `users:update` ve el listado de usuarios
- **THEN** no se muestra «Editar» en ningún usuario

### Requirement: Formulario de edición con los datos actuales
Al elegir «Editar», la pantalla SHALL consultar los datos del usuario y abrir un formulario precargado con cédula, primer nombre, primer apellido, correo y teléfono. La cédula MUST mostrarse bloqueada, sin permitir cambios.

#### Scenario: Apertura del formulario
- **WHEN** el Administrador elige «Editar» en "Carlos Pérez"
- **THEN** se abre el formulario con los datos actuales de Carlos, incluido su teléfono
- **AND** el campo de cédula está deshabilitado

#### Scenario: Falla la consulta del usuario
- **WHEN** la consulta de los datos del usuario falla
- **THEN** se muestra el error en un toast y no se abre el formulario

### Requirement: Consulta de un usuario dado de baja
Al elegir «Ver datos» en un usuario dado de baja, la pantalla SHALL mostrar sus datos solo para consulta, sin campos editables ni botón «Guardar».

#### Scenario: Ficha de un usuario dado de baja
- **WHEN** el Administrador abre la ficha de "Luis Ríos", que fue dado de baja
- **THEN** ve sus datos con todos los campos deshabilitados
- **AND** solo puede cerrar la ficha

### Requirement: Validar el formulario antes de guardar
El formulario SHALL validar en el navegador los mismos campos y mensajes que la API antes de enviarla, y MUST resaltar cada campo rechazado.

#### Scenario: Nombre vacío
- **WHEN** el Administrador borra el nombre y presiona «Guardar»
- **THEN** no se llama a la API
- **AND** se resalta el nombre y se muestra `"Complete los campos obligatorios"`

#### Scenario: Correo o teléfono inválido
- **WHEN** el Administrador escribe el correo `"carlos@"` o el teléfono `"0991"` y presiona «Guardar»
- **THEN** no se llama a la API
- **AND** el campo se resalta con `"Formato no válido"`

#### Scenario: Teléfono con caracteres permitidos
- **WHEN** el Administrador escribe en el teléfono
- **THEN** el campo solo conserva dígitos, un `+` inicial, espacios, guiones, paréntesis, puntos hasta 20 caracteres
- **AND** antes de llamar a la API se valida la misma regla que la API: nacional de 10 dígitos que empieza por `0`, o internacional con `+` y 8 a 15 dígitos
- **AND** el teléfono es obligatorio: si queda vacío no se llama a la API y se muestra `"Complete los campos obligatorios"`

#### Scenario: Código de país del teléfono
- **WHEN** se abre el formulario de registro o de edición
- **THEN** junto al teléfono se muestra el campo «Código de país», editable a mano, con `+593` (Ecuador) por defecto
- **AND** al editar un teléfono internacional guardado (por ejemplo `+13055550123`), el código (`+1`) y el número se muestran separados
- **WHEN** el Administrador guarda con `+593` y un número que empieza por `0`
- **THEN** se envía el número nacional tal cual (`0992222222`); con otro código, o un número sin el `0` inicial, se envía en formato internacional (`+57 300 123 4567`)

#### Scenario: Límite de longitud de los campos
- **WHEN** el Administrador escribe más caracteres de los permitidos
- **THEN** el nombre y el apellido no pasan de 100 caracteres y el correo no pasa de 255, los mismos límites que acepta la API

#### Scenario: Nombre o apellido demasiado corto (CP-213)
- **WHEN** el Administrador deja el nombre o el apellido con 1 carácter y presiona «Guardar»
- **THEN** no se llama a la API
- **AND** el campo se resalta con `"Formato no válido"`

#### Scenario: La API rechaza el correo
- **WHEN** la API responde que el correo ya se encuentra registrado
- **THEN** el formulario sigue abierto, resalta el correo y muestra `"El correo ya se encuentra registrado"`

### Requirement: Guardar y cancelar la edición
Al guardar con éxito, la pantalla SHALL cerrar el formulario, mostrar `"Datos actualizados correctamente"` en un toast y reflejar los datos nuevos en el listado sin recargar la página. Al cancelar, MUST cerrar el formulario sin llamar a la API.

#### Scenario: Guardado exitoso
- **WHEN** el Administrador cambia el teléfono y presiona «Guardar»
- **THEN** el formulario se cierra y un toast de éxito muestra `"Datos actualizados correctamente"`
- **AND** el listado muestra los datos nuevos

#### Scenario: El aviso al correo anterior no se envió
- **WHEN** la API guarda el cambio de correo, pero responde `noticeSent: false`
- **THEN** el formulario se cierra y el toast de éxito muestra `"Datos actualizados correctamente"`
- **AND** un segundo toast de advertencia indica que no se pudo enviar el aviso al correo anterior

#### Scenario: Cancelar la edición
- **WHEN** el Administrador cambia el teléfono sin guardar y presiona «Cancelar»
- **THEN** el formulario se cierra sin llamar a la API y se conservan los datos anteriores

#### Scenario: Guardado en curso
- **WHEN** la API todavía no responde
- **THEN** los botones «Guardar» y «Cancelar» quedan deshabilitados para evitar un doble envío

