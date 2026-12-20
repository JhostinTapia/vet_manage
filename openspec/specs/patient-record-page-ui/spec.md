# patient-record-page-ui Specification

## Purpose

Página dedicada de ficha clínica del paciente (`/pets/:patientId`) con pestañas por permiso para historia clínica, vacunación, desparasitación y datos del paciente.

## Requirements

### Requirement: Ficha del paciente en su propia ruta
La aplicación SHALL mostrar la ficha del paciente en `/pets/:patientId`, cargada con `GET /api/v1/pets/:patientId`, con una cabecera que muestre el nombre, el código, el estado, la especie y raza, la edad, el sexo y el propietario. Si el paciente no existe, MUST mostrar «Paciente no encontrado» con un enlace al listado.

#### Scenario: Abrir la ficha por enlace
- **WHEN** un usuario con `pets:read` abre `/pets/{id}` directamente o recarga la página
- **THEN** la ficha se carga y muestra la cabecera del paciente

#### Scenario: Paciente inexistente
- **WHEN** el usuario abre `/pets/{id}` de un paciente que no existe
- **THEN** la página muestra «Paciente no encontrado» y un enlace a Pacientes

### Requirement: Pestañas de la ficha según permisos
La ficha SHALL organizar su contenido en las pestañas «Historia clínica» (con `medical-history:read`), «Vacunación» (con `vaccinations:read`), «Desparasitación» (espacio reservado para el siguiente sprint) y «Datos del paciente». La pestaña activa MUST reflejarse en el parámetro `?tab=` de la URL.

#### Scenario: Técnico sin permiso de historia
- **WHEN** un usuario sin `medical-history:read` abre la ficha
- **THEN** no se muestra la pestaña «Historia clínica» y se abre la primera pestaña disponible

#### Scenario: Enlace a una pestaña
- **WHEN** el usuario abre `/pets/{id}?tab=vacunacion`
- **THEN** la ficha se abre en la pestaña «Vacunación»

### Requirement: Historia clínica como tarjeta única
La pestaña «Historia clínica» SHALL mostrar la historia del paciente en una sola tarjeta con el número de historia clínica, la fecha y el usuario de registro, los antecedentes, el estado actual y las correcciones, de la más reciente a la más antigua. Si el paciente no tiene historia, MUST mostrar el formulario de registro dentro de la página, con las mismas validaciones y mensajes. La corrección de antecedentes MUST hacerse en un panel lateral que muestre el antecedente actual en solo lectura.

#### Scenario: Paciente con historia
- **WHEN** el veterinario abre la pestaña «Historia clínica» de un paciente con historia
- **THEN** ve la tarjeta con el número HC, los antecedentes, el estado actual y las correcciones

#### Scenario: Registrar la historia
- **WHEN** el veterinario abre la pestaña de un paciente activo sin historia, completa los antecedentes y el estado actual y guarda
- **THEN** se muestra «Historia clínica registrada exitosamente» y la tarjeta con el número de historia generado

#### Scenario: Corregir antecedentes
- **WHEN** el veterinario pulsa «Corregir antecedentes», ingresa el motivo y el nuevo texto y guarda
- **THEN** se muestra «Corrección de antecedentes registrada exitosamente», el panel se cierra y la corrección aparece primera en la lista, con el usuario y la fecha

### Requirement: Vacunación en la ficha
La pestaña «Vacunación» SHALL mostrar las vacunaciones del paciente de la más reciente a la más antigua y la acción «Registrar vacuna» con `vaccinations:create`. El detalle, la edición y el historial de cambios de una vacunación MUST abrirse en un panel lateral, con las mismas reglas y mensajes actuales.

#### Scenario: Ver el detalle de una vacunación
- **WHEN** el usuario abre una vacunación de la tabla
- **THEN** se abre un panel con las pestañas «Detalle» e «Historial de cambios»

### Requirement: Datos del paciente en la ficha
La pestaña «Datos del paciente» SHALL mostrar todos los datos del paciente y de su propietario en solo lectura, y la acción «Editar datos» con `pets:update` si el paciente no está dado de baja, que abre el panel de edición.

#### Scenario: Editar desde la ficha
- **WHEN** el usuario cambia el peso en «Editar datos» y guarda
- **THEN** se muestra el mensaje de éxito y la ficha muestra el peso nuevo sin recargar
