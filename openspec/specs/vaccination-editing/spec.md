# vaccination-editing Specification

## Purpose

Edición de una vacunación registrada de un paciente (HU-22): actualización de datos con las mismas validaciones de HU-21, conservación de los datos de auditoría en solo lectura, historial de cambios append-only, detección de guardados sin cambios reales y control de permisos `vaccinations:update` y `vaccinations:read`.

> Nota de alcance: el Escenario 10 de HU-22 (impedir la edición de una vacunación anulada) no forma parte de este cambio porque depende de HU-24. Se implementará cuando exista el estado de anulación.

## Requirements

### Requirement: Editar una vacunación registrada

El sistema SHALL permitir a un usuario autorizado actualizar la fecha de aplicación, vacuna, laboratorio, lote, dosis, fecha de la próxima vacuna y observaciones de una vacunación existente de un paciente.

#### Scenario: Actualización exitosa de la vacunación

- **WHEN** el usuario autorizado modifica uno o varios datos válidos y confirma la edición
- **THEN** el sistema actualiza la vacunación en la base de datos
- **AND** responde con el mensaje `Vacunación actualizada correctamente`
- **AND** devuelve la vacunación con los valores actualizados

#### Scenario: Actualización de varios campos a la vez

- **WHEN** el usuario cambia la fecha de aplicación, el lote, la dosis y las observaciones en una misma edición
- **THEN** el sistema guarda todos los valores nuevos de forma atómica
- **AND** conserva sin cambios los campos que no fueron modificados

#### Scenario: Vacunación inexistente o de otro paciente

- **WHEN** el usuario intenta editar una vacunación que no existe o que pertenece a otro paciente
- **THEN** el sistema responde con error `404`
- **AND** no actualiza datos ni registra historial de cambios

### Requirement: Mantener los datos de auditoría en solo lectura

El sistema SHALL conservar el usuario que aplicó la vacunación y la fecha y hora de registro como datos de solo lectura durante la edición.

#### Scenario: Visualización de datos de auditoría

- **WHEN** el usuario abre el formulario de edición de una vacunación
- **THEN** el sistema muestra el usuario que la aplicó y la fecha y hora de registro
- **AND** no permite modificar esos valores

#### Scenario: Intento de modificar el usuario o la fecha de registro

- **WHEN** la petición de edición incluye el usuario que aplicó o la fecha y hora de registro
- **THEN** el sistema rechaza la petición
- **AND** mantiene los valores originales sin cambios

### Requirement: Registrar automáticamente el historial de cambios

El sistema SHALL registrar en un historial append-only una entrada por cada campo modificado, incluyendo el campo, el valor anterior, el valor nuevo, el usuario que realizó la modificación y la fecha y hora del cambio en formato `DD-MM-AAAA HH:mm`.

#### Scenario: Registro de un campo modificado

- **WHEN** el usuario modifica el lote de `A123` a `B456` y guarda los cambios
- **THEN** el sistema agrega una entrada de historial para el campo lote con valor anterior `A123`, valor nuevo `B456`, usuario y fecha/hora
- **AND** la entrada permite mostrar el detalle `Lote: "A123" cambia a "B456"`

#### Scenario: Registro de varios campos modificados

- **WHEN** el usuario modifica más de un campo en la misma edición
- **THEN** el sistema agrega una entrada de historial por cada campo que cambió
- **AND** no agrega entradas para los campos que permanecieron iguales

#### Scenario: Modificación de observaciones

- **WHEN** el usuario modifica el contenido de las observaciones y guarda los cambios
- **THEN** el sistema actualiza las observaciones
- **AND** registra ese cambio como una nueva entrada del historial

#### Scenario: Conservar entradas anteriores

- **WHEN** el usuario edita una vacunación que ya tiene entradas de historial
- **THEN** el sistema agrega las nuevas entradas a continuación de las anteriores
- **AND** no sobrescribe ni elimina entradas previas

#### Scenario: Historial de solo lectura

- **WHEN** el usuario consulta el historial de cambios de una vacunación
- **THEN** el sistema lo muestra en modo solo lectura
- **AND** no ofrece acciones para modificar ni eliminar entradas

### Requirement: Guardar sin cambios reales

El sistema SHALL comparar los datos recibidos con los valores actuales antes de actualizar y no debe generar historial cuando no existe ninguna diferencia.

#### Scenario: Guardar sin modificar ningún dato

- **WHEN** el usuario guarda la edición sin haber modificado ningún dato
- **THEN** el sistema no actualiza la vacunación
- **AND** no agrega ninguna entrada al historial de cambios
- **AND** responde con el mensaje `No se detectaron cambios para guardar`

### Requirement: Validar los datos durante la edición

El sistema SHALL aplicar las mismas validaciones de HU-21 antes de actualizar una vacunación y no debe actualizar ni registrar historial si alguna validación falla.

#### Scenario: Omitir campos obligatorios

- **WHEN** el usuario deja vacío uno o más campos obligatorios (fecha de aplicación, vacuna, laboratorio, lote o dosis)
- **THEN** el sistema detiene la actualización
- **AND** resalta los campos vacíos y responde con el mensaje `Por favor, complete todos los campos obligatorios`
- **AND** conserva los datos previamente registrados y no agrega entradas al historial

#### Scenario: Fechas inválidas

- **WHEN** el usuario ingresa una fecha de aplicación posterior a la fecha actual o una fecha de la próxima vacuna igual o anterior a la fecha de aplicación
- **THEN** el sistema rechaza la actualización
- **AND** resalta los campos con error y responde con el mensaje `Las fechas ingresadas no son válidas`
- **AND** conserva los datos previamente registrados y no agrega entradas al historial

#### Scenario: Dosis o lote con formato inválido

- **WHEN** el usuario ingresa una dosis sin cantidad mayor a cero o sin unidad, o un lote con espacios o símbolos
- **THEN** el sistema rechaza la actualización
- **AND** resalta los campos con error y devuelve los mensajes de dosis y lote de HU-21
- **AND** conserva los datos previamente registrados y no agrega entradas al historial

#### Scenario: Vacuna inexistente en el catálogo

- **WHEN** el usuario envía una vacuna que no existe en el catálogo disponible
- **THEN** el sistema rechaza la actualización
- **AND** resalta el campo vacuna y no agrega entradas al historial

### Requirement: Controlar permisos de edición y consulta del historial

El sistema SHALL exigir el permiso `vaccinations:update` para editar una vacunación y `vaccinations:read` para consultar su historial de cambios.

#### Scenario: Usuario sin permiso de edición

- **WHEN** un usuario sin el permiso `vaccinations:update` intenta editar una vacunación
- **THEN** el sistema rechaza la operación con error `403`
- **AND** no actualiza datos ni registra historial

#### Scenario: Usuario autorizado consulta el historial

- **WHEN** un usuario con el permiso `vaccinations:read` consulta el historial de una vacunación
- **THEN** el sistema devuelve las entradas en orden cronológico
- **AND** incluye campo, valor anterior, valor nuevo, usuario y fecha/hora

### Requirement: Indicar el alcance de la vacunación anulada

El sistema SHALL mantener fuera de este cambio la edición de vacunaciones anuladas hasta que HU-24 defina el estado y las reglas de anulación.

#### Scenario: Vacunación sin estado de anulación

- **WHEN** se edita una vacunación en el alcance actual
- **THEN** el sistema no evalúa ni modifica un estado de anulación inexistente
- **AND** la regla de bloqueo de vacunaciones anuladas queda pendiente para HU-24
