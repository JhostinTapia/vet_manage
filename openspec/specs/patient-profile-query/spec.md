# patient-profile-query Specification

## Purpose

Consulta individual de un paciente por su identificador UUID para alimentar la ficha del paciente (`/pets/:patientId`).

## Requirements

### Requirement: Consultar un paciente por su identificador
La API SHALL exponer `GET /api/v1/pets/:patientId`, protegido con el permiso `pets:read`, que devuelva el paciente en cualquier estado con los mismos campos que un resultado de la búsqueda: código, nombre, sexo, fecha de nacimiento, peso, talla, estado reproductivo, color, estado, datos de la baja, especie, raza y cliente. MUST responder 404 con «Paciente no encontrado» si no existe, y 400 si el identificador no es un UUID.

#### Scenario: Paciente existente
- **WHEN** un usuario con `pets:read` consulta `GET /api/v1/pets/{id}` de un paciente registrado
- **THEN** la API responde 200 con los datos del paciente, su especie, su raza y su cliente

#### Scenario: Paciente inexistente
- **WHEN** un usuario consulta un UUID que no corresponde a ningún paciente
- **THEN** la API responde 404 con el mensaje «Paciente no encontrado»

#### Scenario: Sin permiso
- **WHEN** un usuario sin `pets:read` consulta el endpoint
- **THEN** la API responde 403

#### Scenario: Rutas del catálogo intactas
- **WHEN** un usuario consulta `GET /api/v1/pets/species` o `GET /api/v1/pets/breeds`
- **THEN** la API responde con el catálogo correspondiente y no lo trata como un identificador de paciente
