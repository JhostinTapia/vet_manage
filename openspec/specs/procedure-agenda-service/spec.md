# procedure-agenda-service Specification

## Purpose

Define la relación opcional entre los procedimientos del catálogo clínico (`Procedure.servicioId`) y los servicios de la agenda (`Servicio`), sin publicación ni sincronización automática de servicios o tarifas.

## Requirements

### Requirement: Servicio de agenda opcional en el procedimiento
El sistema SHALL permitir indicar, al registrar un procedimiento, el servicio de la agenda en el que se agenda (`servicioId`, opcional). Un servicio MAY agrupar varios procedimientos y un procedimiento MUST pertenecer a un servicio como máximo. Si no se indica, el procedimiento solo se registra dentro de una atención clínica.

#### Scenario: Registrar con servicio
- **WHEN** un usuario autorizado registra «Castración» con el servicio activo «Cirugía»
- **THEN** el procedimiento queda asociado a «Cirugía» y el listado muestra el servicio

#### Scenario: Registrar sin servicio
- **WHEN** un usuario autorizado registra «Limpieza de herida» sin servicio
- **THEN** el procedimiento se crea sin servicio y el listado indica que solo se usa en una atención

#### Scenario: Servicio inexistente
- **WHEN** el servicio enviado no existe
- **THEN** el sistema responde 404 «El servicio seleccionado no existe» y no registra el procedimiento

#### Scenario: Servicio inactivo
- **WHEN** el servicio enviado está inactivo
- **THEN** el sistema responde 409 «El servicio seleccionado está inactivo» y no registra el procedimiento

### Requirement: El catálogo no crea servicios ni tarifas
El sistema MUST NOT crear, actualizar ni activar servicios o tarifas de la agenda al registrar, inactivar o activar un procedimiento, ni al listar sucursales o servicios.

#### Scenario: Registrar muchos procedimientos
- **WHEN** se registran 50 procedimientos
- **THEN** la lista de servicios de la agenda y sus tarifas no cambia

#### Scenario: Inactivar un procedimiento
- **WHEN** un usuario autorizado inactiva un procedimiento con servicio
- **THEN** solo cambia el estado del procedimiento y el servicio conserva el suyo

### Requirement: Consulta de procedimientos con su servicio
`GET /procedures` SHALL incluir en cada procedimiento su servicio (`id`, `nombre`, `duracionMaximaMin`) o `null`, y MUST aceptar el filtro `servicioId`.

#### Scenario: Filtrar por servicio
- **WHEN** se consulta `GET /procedures?servicioId=<id de Cirugía>`
- **THEN** la respuesta contiene solo los procedimientos de «Cirugía»

### Requirement: Servicios disponibles para el formulario
`GET /procedures/agenda-services` SHALL devolver los servicios activos (`id`, `nombre`, `duracionMaximaMin`) ordenados por nombre, para usuarios con `procedures:read`, sin permitir crear ni editar servicios.

#### Scenario: Llenar el desplegable
- **WHEN** un Técnico Veterinario con `procedures:read` abre el formulario
- **THEN** recibe los servicios activos y no los inactivos

#### Scenario: Sin permiso
- **WHEN** un usuario sin `procedures:read` consulta el endpoint
- **THEN** el sistema responde 403

### Requirement: Estado del procedimiento sin dependencia de la agenda
Inactivar o activar un procedimiento SHALL cambiar solo su estado y registrar la auditoría. Activarlo MUST seguir exigiendo que su tipo esté activo.

#### Scenario: Activar con tipo inactivo
- **WHEN** se activa un procedimiento cuyo tipo está inactivo
- **THEN** el sistema responde 409 «No se puede activar el procedimiento porque su tipo está inactivo»
