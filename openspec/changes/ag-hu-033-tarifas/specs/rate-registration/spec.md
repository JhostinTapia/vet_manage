## ADDED Requirements

### Requirement: Registrar la tarifa de un servicio en una sucursal

Agenda MUST cumplir los siguientes escenarios.

#### Scenario: CP-033-01 Registrar la primera tarifa de un servicio en una sucursal

- **GIVEN** Dado que Consulta general está activa, tiene tarifa de USD 20,00 en Loja y no tiene tarifa en Vilcabamba.
- **WHEN** Cuando el administrador registra USD 18,50 para Consulta general en Vilcabamba.
- **THEN** Entonces se guarda la tarifa Activa de USD 18,50; las citas nuevas de Consulta general en Vilcabamba se registran con USD 18,50 y Loja conserva USD 20,00.

#### Scenario: CP-033-02 Intentar registrar una segunda tarifa para el mismo servicio y sucursal

- **GIVEN** Dado que Consulta general ya tiene tarifa en Loja.
- **WHEN** Cuando el administrador intenta registrar otra tarifa de Consulta general para Loja.
- **THEN** Entonces se muestra "Este servicio ya tiene una tarifa en esta sucursal; cambie su importe o reactívela" y no se crea otra tarifa.

#### Scenario: CP-033-03 Intentar guardar con datos incompletos o un importe incorrecto

- **GIVEN** Dado que el administrador abrió el formulario de tarifa.
- **WHEN** Cuando no selecciona servicio ni sucursal, o ingresa un importe de 0, negativo o con tres decimales.
- **THEN** Entonces se muestran "Seleccione el servicio", "Seleccione la sucursal" o "Ingrese un importe mayor a cero con hasta dos decimales", según el caso, y no se guarda la tarifa.

#### Scenario: CP-033-04 Intentar reservar un servicio sin tarifa

- **GIVEN** Dado que Cirugía menor está activa pero no tiene tarifa en Loja.
- **WHEN** Cuando la recepcionista intenta registrar una cita de Cirugía menor en Loja.
- **THEN** Entonces se muestra "El servicio no tiene una tarifa activa en esta sucursal" y no se guarda la cita.

#### Scenario: CP-033-05 Intentar registrar una tarifa sin permiso

- **GIVEN** Dado que una recepcionista inició sesión.
- **WHEN** Cuando intenta registrar una tarifa.
- **THEN** Entonces se muestra "No tiene permisos para esta acción" y no se crea la tarifa.
