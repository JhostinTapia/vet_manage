# patient-detail-panel-ui Specification

## Purpose

Panel lateral de resumen del paciente en el listado de pacientes, con acceso a la ficha clínica y acciones por permiso y estado.

## Requirements

### Requirement: Panel de resumen del paciente
El listado de pacientes SHALL mostrar en cada fila una acción «Ver», con el nombre accesible «Ver resumen de {nombre}», que abra un panel lateral con el nombre, el código, el estado, el peso, la talla, la edad, la especie y raza, el sexo, el estado reproductivo, el color, la fecha de nacimiento y el propietario con su cédula. El panel MUST cerrarse con «Cerrar», con Esc o al pulsar fuera, y devolver el foco a la acción que lo abrió.

#### Scenario: Abrir el resumen
- **WHEN** el usuario pulsa «Ver» en la fila de «Luna»
- **THEN** se abre el panel con los datos de Luna y los de su propietario

#### Scenario: Paciente dado de baja
- **WHEN** el usuario abre el resumen de un paciente `DEACTIVATED`
- **THEN** el panel muestra la fecha, el responsable y el motivo de la baja

### Requirement: Acceso a la ficha desde el panel
El panel SHALL mostrar el botón «Abrir ficha clínica», que navegue a `/pets/:patientId`.

#### Scenario: Abrir la ficha
- **WHEN** el usuario pulsa «Abrir ficha clínica» en el resumen de Luna
- **THEN** la aplicación navega a la ficha de Luna

### Requirement: Acciones del paciente en el panel
El pie del panel SHALL mostrar «Editar» con `pets:update` si el paciente no está dado de baja, «Inactivar» con `pets:inactivate` si está `ACTIVE`, «Activar» con `pets:activate` si está `INACTIVE` y «Dar de baja» con `pets:deactivate` si no está `DEACTIVATED`. Cada acción MUST conservar la confirmación, los mensajes y las validaciones actuales, y después de cada acción exitosa el panel y la fila MUST mostrar los datos nuevos sin recargar la página.

#### Scenario: Inactivar desde el panel
- **WHEN** un usuario con `pets:inactivate` confirma «Inactivar» en el resumen de un paciente activo
- **THEN** se muestra «Paciente inactivado exitosamente»
- **AND** el panel y la fila muestran el estado «Inactivo»

#### Scenario: Editar desde el panel
- **WHEN** un usuario con `pets:update` pulsa «Editar»
- **THEN** se abre el panel de edición con los datos actuales del paciente
