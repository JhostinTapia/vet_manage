## ADDED Requirements

### Requirement: Inactivar o reactivar una tarifa

Agenda MUST cumplir los siguientes escenarios.

#### Scenario: CP-035-01 Inactivar una tarifa con citas existentes

- **GIVEN** Dado que Cirugía menor tiene tarifa activa de USD 110,00 en Vilcabamba y una cita registrada para el 18/12/2026.
- **WHEN** Cuando el gerente inactiva esa tarifa y confirma.
- **THEN** Entonces la tarifa queda Inactiva; la cita del 18/12/2026 conserva USD 110,00; Cirugía menor sigue disponible en Loja.

#### Scenario: CP-035-02 Intentar reservar con la tarifa inactiva

- **GIVEN** Dado que la tarifa de Cirugía menor en Vilcabamba está inactiva.
- **WHEN** Cuando la recepcionista intenta registrar una cita de Cirugía menor en Vilcabamba.
- **THEN** Entonces se muestra "El servicio no tiene una tarifa activa en esta sucursal" y no se guarda la cita.

#### Scenario: CP-035-03 Reactivar una tarifa

- **GIVEN** Dado que la tarifa de Cirugía menor en Vilcabamba está inactiva y su último importe fue USD 110,00.
- **WHEN** Cuando el gerente la reactiva.
- **THEN** Entonces la tarifa vuelve a Activa con USD 110,00 y se pueden registrar citas nuevas de ese servicio en Vilcabamba.

#### Scenario: CP-035-04 Intentar inactivar una tarifa sin permiso

- **GIVEN** Dado que una recepcionista inició sesión.
- **WHEN** Cuando intenta inactivar una tarifa.
- **THEN** Entonces se muestra "No tiene permisos para esta acción" y la tarifa conserva su estado.
