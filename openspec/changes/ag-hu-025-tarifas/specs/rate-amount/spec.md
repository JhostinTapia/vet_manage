## ADDED Requirements

### Requirement: Actualizar el importe de una tarifa

Agenda MUST cumplir los siguientes escenarios.

#### Scenario: CP-025-01 Cambiar la tarifa sin alterar citas anteriores

- **GIVEN** Dado que la tarifa de Consulta general en Loja es USD 20,00 y ya existe una cita registrada con ese precio que todavía no se ha pagado.
- **WHEN** Cuando el administrador cambia la tarifa a USD 25,00 y después se registra otra cita.
- **THEN** Entonces la cita anterior sigue costando USD 20,00 y la nueva cuesta USD 25,00; el historial muestra el cambio de USD 20,00 a USD 25,00 con su responsable, fecha y hora.

#### Scenario: CP-025-02 Intentar guardar un importe incorrecto o vacío

- **GIVEN** Dado que el administrador está cambiando la tarifa de Consulta general en Loja.
- **WHEN** Cuando ingresa cero, un valor negativo, texto, un importe con tres decimales o deja el campo vacío.
- **THEN** Entonces los valores incorrectos muestran "Ingrese un importe mayor a cero con hasta dos decimales" y el campo vacío muestra "El campo tarifa es obligatorio"; no se guarda el cambio.

#### Scenario: CP-025-03 Intentar guardar el mismo importe

- **GIVEN** Dado que la tarifa vigente es USD 20,00.
- **WHEN** Cuando el administrador guarda USD 20,00.
- **THEN** Entonces se muestra "El nuevo importe es igual al vigente" y no se agrega un registro al historial.

#### Scenario: CP-025-04 Intentar cambiar una tarifa inactiva

- **GIVEN** Dado que la tarifa de Vacunación en Vilcabamba está inactiva.
- **WHEN** Cuando el gerente intenta cambiar su importe.
- **THEN** Entonces se muestra "Reactive la tarifa antes de cambiar su importe" y la tarifa no cambia.

#### Scenario: CP-025-05 Intentar cambiar una tarifa sin permiso

- **GIVEN** Dado que una recepcionista inició sesión.
- **WHEN** Cuando intenta guardar un cambio de tarifa.
- **THEN** Entonces se muestra "No tiene permisos para esta acción" y el catálogo conserva el valor anterior.
