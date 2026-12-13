## ADDED Requirements

### Requirement: Componente de historial clínico desde ficha de paciente
El sistema SHALL proveer un componente de historial clínico accesible desde la lista de pacientes, con diseño base igual al de la ficha de mascota seleccionada, mostrando datos del paciente y el estado de su historia clínica.

#### Scenario: Abrir historial clínico de paciente activo
- **WHEN** el usuario selecciona `Historial Clínico` en un paciente `ACTIVE`
- **THEN** se abre el componente de historial clínico con la misma estructura visual base de la ficha del paciente y los datos del paciente seleccionado

#### Scenario: Paciente sin historia clínica
- **WHEN** se abre el historial clínico de un paciente activo sin historia clínica registrada
- **THEN** el componente muestra estado vacío de historia clínica y un botón para acceder al registro de HU-29

#### Scenario: Paciente con historia clínica registrada
- **WHEN** se abre el historial clínico de un paciente con historia clínica registrada
- **THEN** el componente muestra número de historia clínica, antecedentes, estado actual y fecha/hora de registro

### Requirement: Formulario de registro HU-29
El frontend SHALL presentar un formulario de HU-29 con campos de antecedentes y estado actual, validaciones de longitud 10-150, y acciones de guardar/cancelar.

#### Scenario: Validación local de longitud
- **WHEN** el usuario ingresa un campo con menos de 10 o más de 150 caracteres y intenta guardar
- **THEN** el frontend muestra error de validación y no envía la solicitud

#### Scenario: Guardado exitoso
- **WHEN** el usuario guarda datos válidos para un paciente elegible
- **THEN** el frontend muestra confirmación de éxito, actualiza la vista del historial clínico y conserva el contexto del paciente

#### Scenario: Error de negocio del backend
- **WHEN** el backend rechaza el registro por historia existente, paciente no activo o permisos
- **THEN** el frontend muestra el mensaje de error y mantiene los datos ingresados para corrección cuando aplique

### Requirement: Coexistencia futura con HU-30
El componente de historial clínico SHALL reservar un punto de extensión visible o estructural para acciones de atención clínica futura (HU-30), sin implementar el flujo HU-30.

#### Scenario: Visualización sin HU-30 implementada
- **WHEN** el usuario abre el historial clínico
- **THEN** la interfaz no rompe por ausencia de HU-30 y no expone un formulario de atención clínica falso o incompleto
