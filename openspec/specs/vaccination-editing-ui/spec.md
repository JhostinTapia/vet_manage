# vaccination-editing-ui Specification

## Purpose

Interfaz de edición de vacunaciones en la ficha del paciente (HU-22): acción de edición según permisos, formulario precargado con datos de auditoría en solo lectura, guardado con reflejo en la lista e historial de cambios en solo lectura.

## Requirements

### Requirement: Ofrecer la acción de editar vacunación

La interfaz de la ficha del paciente SHALL mostrar una acción `Editar` por cada vacunación registrada cuando el usuario tenga el permiso `vaccinations:update`.

#### Scenario: Mostrar la acción de edición a un usuario autorizado

- **WHEN** un usuario con el permiso `vaccinations:update` consulta las vacunaciones de un paciente
- **THEN** la interfaz muestra la acción `Editar` en cada vacunación
- **AND** al seleccionarla abre el formulario de edición con los datos de esa vacunación

#### Scenario: Ocultar la acción de edición sin permiso

- **WHEN** un usuario sin el permiso `vaccinations:update` consulta las vacunaciones de un paciente
- **THEN** la interfaz no muestra la acción `Editar`
- **AND** no permite abrir el formulario de edición

### Requirement: Precargar el formulario de edición

El formulario de edición SHALL mostrar los valores actuales de la vacunación y SHALL presentar el usuario que la aplicó y la fecha y hora de registro como datos de solo lectura.

#### Scenario: Apertura del formulario con datos precargados

- **WHEN** el usuario abre la edición de una vacunación
- **THEN** el formulario muestra la fecha de aplicación, vacuna, laboratorio, lote, dosis, fecha de la próxima vacuna y observaciones actuales
- **AND** muestra el usuario que aplicó la vacunación y la fecha y hora de registro sin permitir modificarlos

#### Scenario: Vacunación antigua sin identificador de catálogo

- **WHEN** la vacunación no tiene un identificador de vacuna del catálogo
- **THEN** el formulario intenta preseleccionar la vacuna por nombre
- **AND** si no encuentra coincidencia, solicita seleccionar una vacuna antes de guardar

### Requirement: Guardar cambios desde el formulario

El formulario SHALL permitir guardar los cambios realizados y SHALL reflejar el resultado en la lista de vacunaciones del paciente.

#### Scenario: Guardado exitoso

- **WHEN** el usuario modifica datos válidos y presiona `Guardar cambios`
- **THEN** la interfaz muestra el mensaje `Vacunación actualizada correctamente`
- **AND** actualiza la fila de la vacunación con los valores nuevos
- **AND** recarga el historial de cambios

#### Scenario: Guardar sin cambios

- **WHEN** el usuario presiona `Guardar cambios` sin haber modificado ningún dato
- **THEN** la interfaz muestra el mensaje `No se detectaron cambios para guardar`
- **AND** no actualiza la fila ni agrega entradas al historial

#### Scenario: Error de validación al guardar

- **WHEN** el usuario envía datos inválidos o incompletos
- **THEN** la interfaz resalta los campos con error y muestra el mensaje correspondiente
- **AND** conserva los datos previamente registrados
- **AND** no agrega entradas al historial

### Requirement: Mostrar el historial de cambios en solo lectura

La interfaz SHALL mostrar el historial de cambios de la vacunación en modo solo lectura, con el detalle de cada modificación.

#### Scenario: Historial con cambios registrados

- **WHEN** el usuario abre el historial de una vacunación con cambios
- **THEN** la interfaz muestra cada entrada con el detalle del cambio, el usuario y la fecha y hora en formato `DD-MM-AAAA HH:mm`
- **AND** presenta el detalle en el formato `Lote: "A123" cambia a "B456"`
- **AND** no ofrece controles para editar ni eliminar entradas

#### Scenario: Historial sin cambios registrados

- **WHEN** el usuario abre el historial de una vacunación sin modificaciones previas
- **THEN** la interfaz indica que no hay cambios registrados

#### Scenario: Historial desactualizado tras editar

- **WHEN** el usuario guarda una modificación exitosa
- **THEN** la interfaz actualiza el historial mostrado
- **AND** conserva las entradas anteriores junto con las nuevas
