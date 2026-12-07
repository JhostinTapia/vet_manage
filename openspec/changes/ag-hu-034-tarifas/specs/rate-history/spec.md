## ADDED Requirements

### Requirement: Consultar el historial de precios de una tarifa

Agenda MUST cumplir los siguientes escenarios.

#### Scenario: CP-034-01 Ver los cambios de precio de una tarifa

- **GIVEN** Dado que la tarifa de Consulta general en Loja se registró con USD 20,00 el 01/12/2026 a las 09:00 y se cambió a USD 25,00 el 15/12/2026 a las 08:30.
- **WHEN** Cuando el gerente consulta su historial.
- **THEN** Entonces se muestran dos filas: USD 25,00 desde 15/12/2026 08:30 (vigente) y USD 20,00 desde 01/12/2026 09:00 hasta 15/12/2026 08:30, cada una con su responsable.

#### Scenario: CP-034-02 Ver una inactivación en el historial

- **GIVEN** Dado que la tarifa de Vacunación en Vilcabamba se inactivó el 10/12/2026 y se reactivó el 20/12/2026.
- **WHEN** Cuando el administrador consulta su historial.
- **THEN** Entonces se muestran la inactivación y la reactivación con su fecha, hora y responsable, además de los importes.

#### Scenario: CP-034-03 Intentar modificar un registro del historial

- **GIVEN** Dado que el administrador está viendo el historial de una tarifa.
- **WHEN** Cuando intenta editar o eliminar un registro.
- **THEN** Entonces no existe la opción y, si se intenta por otro medio, se rechaza sin cambiar el historial.

#### Scenario: CP-034-04 Intentar consultar el historial sin permiso

- **GIVEN** Dado que una recepcionista inició sesión.
- **WHEN** Cuando intenta abrir el historial de una tarifa.
- **THEN** Entonces se muestra "No tiene permisos para esta acción".
