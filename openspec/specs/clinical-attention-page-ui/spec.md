# clinical-attention-page-ui Specification

## Purpose

Define la interfaz unificada de la página de atención clínica (HU-30, HU-31, HU-34, HU-35 y HU-36): cabecera del paciente con antecedentes, sección de consulta, receta médica integrada con modal por medicamento, protección contra pérdida de cambios de receta, confirmación de guardado y vista de atención finalizada.

## Requirements

### Requirement: Cabecera con los datos del paciente
La página de atención clínica SHALL mostrar en su cabecera el nombre, la especie y raza, la edad, el sexo, el peso y el estado del paciente, el nombre del propietario, el número de historia clínica y la fecha y estado de la cita, y el enlace «Ver historia clínica» a `/pets/:patientId?tab=historia` para usuarios con `medical-history:read`. Si no se pueden cargar los datos ampliados del paciente, MUST mostrar los datos del contexto sin bloquear la atención.

#### Scenario: Atender a un paciente
- **WHEN** el veterinario abre la atención de la cita en curso de «Luna»
- **THEN** la cabecera muestra la especie, la edad, el peso, el propietario y el número HC de Luna

#### Scenario: Antecedentes a la vista
- **WHEN** el paciente tiene historia clínica con antecedentes
- **THEN** la cabecera muestra los antecedentes en una franja destacada con el enlace «Ver historia»

#### Scenario: Falta la historia clínica
- **WHEN** el paciente no tiene historia clínica
- **THEN** la página muestra el aviso que bloquea el registro y el acceso «Registrar historia clínica» a la ficha del paciente

### Requirement: Receta médica como sección de la página
La página SHALL mostrar la receta médica como una sección propia, con la fecha de emisión y el veterinario, la lista de medicamentos con las acciones «Editar» y «Retirar», los campos «Indicaciones generales» y «Observaciones», y los botones «Guardar receta médica» y «Generar PDF» (este último solo con `prescriptions:export`). Las validaciones, mensajes y permisos MUST ser los mismos de HU-34 y HU-36.

#### Scenario: Receta en solo lectura
- **WHEN** la atención ya fue guardada
- **THEN** la sección muestra los medicamentos, las indicaciones y las observaciones sin controles de edición, y «Generar PDF» para usuarios con `prescriptions:export`

#### Scenario: Generar el PDF durante la atención
- **WHEN** el veterinario guardó la receta y pulsa «Generar PDF» en la sección
- **THEN** se descarga el PDF de la receta y se muestra «Receta médica generada en PDF»

### Requirement: Modal para agregar o editar un medicamento
La acción «Agregar medicamento» SHALL abrir un modal con los campos del medicamento (nombre, presentación, concentración, dosis con unidad, vía, frecuencia y duración) y las mismas validaciones de HU-34. Al pulsar «Agregar» con datos válidos, el modal MUST cerrarse y el medicamento MUST aparecer en la lista. «Editar» MUST abrir el mismo modal con los datos del medicamento y el botón «Actualizar». «Cancelar» MUST cerrar el modal sin cambiar la lista.

#### Scenario: Agregar medicamentos uno a uno
- **WHEN** el veterinario pulsa «Agregar medicamento», completa los datos y pulsa «Agregar», y repite con un segundo medicamento
- **THEN** la lista de la receta muestra los dos medicamentos y la receta queda con cambios sin guardar

#### Scenario: Datos inválidos
- **WHEN** el veterinario pulsa «Agregar» sin el nombre del medicamento
- **THEN** el modal sigue abierto y muestra «El nombre del medicamento es obligatorio»

#### Scenario: Editar un medicamento
- **WHEN** el veterinario pulsa «Editar» en un medicamento, cambia la frecuencia y pulsa «Actualizar»
- **THEN** el modal se cierra y la lista muestra la frecuencia nueva

### Requirement: No perder la receta al finalizar la atención
Mientras la receta tenga cambios sin guardar, la página SHALL deshabilitar «Guardar Atención Clínica» y mostrar «Guarde o descarte los cambios de la receta antes de finalizar la atención». Una receta sin cambios o sin medicamentos MUST NOT bloquear el guardado de la atención.

#### Scenario: Receta sin guardar
- **WHEN** el veterinario agrega un medicamento y no guarda la receta
- **THEN** «Guardar Atención Clínica» está deshabilitado y se muestra el aviso

#### Scenario: Atención sin receta
- **WHEN** el veterinario completa la consulta sin tocar la receta
- **THEN** puede guardar la atención

### Requirement: Confirmar antes de guardar la atención
Al pulsar «Guardar Atención Clínica» con datos válidos, la página SHALL abrir un diálogo que explique que la cita pasará a Finalizada y que la consulta y la receta quedarán en solo lectura, con las acciones «Seguir editando» y «Guardar atención». Solo «Guardar atención» MUST enviar el registro.

#### Scenario: Seguir editando
- **WHEN** el veterinario pulsa «Guardar Atención Clínica» y luego «Seguir editando»
- **THEN** el diálogo se cierra sin llamar a la API y la atención sigue en curso

#### Scenario: Confirmar el guardado
- **WHEN** el veterinario pulsa «Guardar atención» en el diálogo
- **THEN** la página registra la atención con los mismos datos y mensajes de HU-30

### Requirement: Vista de la atención finalizada
Después de guardar la atención, o al abrir una cita que ya tiene atención, la página SHALL mostrar la consulta y la receta en solo lectura, con la fecha y el usuario del registro, y las acciones «Ver historia clínica», «Generar PDF» de la receta (si hay receta y el usuario tiene `prescriptions:export`), «Corregir» y «Volver a citas».

#### Scenario: Guardado exitoso
- **WHEN** el veterinario guarda la atención con datos válidos
- **THEN** se muestra «Atención clínica registrada exitosamente» y la página pasa a la vista finalizada sin volver a la agenda

#### Scenario: Cita ya atendida
- **WHEN** el veterinario abre la atención de una cita que ya tiene atención registrada
- **THEN** la página muestra la vista finalizada con la acción «Corregir»
