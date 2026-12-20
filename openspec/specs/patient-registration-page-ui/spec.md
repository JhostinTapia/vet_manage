# patient-registration-page-ui Specification

## Purpose

Página dedicada de registro de pacientes (`/pets/new`) con creación en línea de especie, raza y cliente mediante paneles laterales.

## Requirements

### Requirement: Registro de paciente en su propia página
La aplicación SHALL ofrecer el registro de paciente en `/pets/new` (con `pets:create`), en un formulario de una sola página con las secciones «Datos del paciente», «Medidas» y «Propietario», y las acciones «Cancelar» y «Guardar paciente». Las validaciones y los mensajes MUST ser los mismos de hoy. Al guardar con éxito, MUST mostrar el mensaje de éxito y abrir la ficha del paciente nuevo.

#### Scenario: Registro exitoso
- **WHEN** la Recepcionista completa el formulario y pulsa «Guardar paciente»
- **THEN** se muestra el mensaje de éxito y la aplicación navega a la ficha del paciente nuevo

#### Scenario: Desde el listado
- **WHEN** el usuario pulsa «Registrar paciente» en el listado
- **THEN** la aplicación navega a `/pets/new`

### Requirement: Crear especie, raza o cliente sin salir del formulario
El formulario SHALL ofrecer «Agregar especie» con `species:create`, «Agregar raza» con `breeds:create` cuando haya una especie elegida, y «Crear cliente nuevo» con `clients:create`. Cada acción MUST abrir un panel lateral con el formulario correspondiente y sus validaciones actuales, y lo creado MUST quedar seleccionado en el formulario del paciente sin perder los datos ya ingresados.

#### Scenario: Especie que no existe
- **WHEN** la Recepcionista pulsa «Agregar especie», registra «Hurón» y guarda
- **THEN** el panel se cierra, «Hurón» queda seleccionada y los demás campos conservan sus valores

#### Scenario: Cliente nuevo
- **WHEN** la Recepcionista pulsa «Crear cliente nuevo», completa los datos y guarda
- **THEN** el cliente se registra y queda seleccionado como propietario

#### Scenario: Sin permiso para crear especies
- **WHEN** un usuario sin `species:create` abre el registro
- **THEN** no se muestra «Agregar especie»
