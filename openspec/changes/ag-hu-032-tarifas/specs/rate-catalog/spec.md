## ADDED Requirements

### Requirement: Consultar el catálogo de Tarifas

Agenda MUST cumplir los siguientes escenarios.

#### Scenario: CP-032-01 Consultar los precios de una sucursal

- **GIVEN** Dado que en Loja Consulta general tiene tarifa activa de USD 20,00 desde el 01/12/2026, Vacunación tiene tarifa activa de USD 15,00 y Cirugía menor está activa pero no tiene tarifa en Loja.
- **WHEN** Cuando el gerente consulta el catálogo filtrando por Loja.
- **THEN** Entonces se muestran tres filas: Consulta general USD 20,00 Activa desde 01/12/2026, Vacunación USD 15,00 Activa y Cirugía menor "Sin tarifa".

#### Scenario: CP-032-02 Consulta de la recepcionista

- **GIVEN** Dado que la tarifa de Vacunación en Vilcabamba está inactiva y la de Consulta general en Vilcabamba está activa.
- **WHEN** Cuando la recepcionista consulta el catálogo de Vilcabamba.
- **THEN** Entonces solo ve Consulta general con su importe; no ve la tarifa inactiva ni opciones para registrar, cambiar o inactivar tarifas.

#### Scenario: CP-032-03 Consultar con filtros sin resultados

- **GIVEN** Dado que ninguna tarifa coincide con los filtros elegidos.
- **WHEN** Cuando el administrador aplica la búsqueda.
- **THEN** Entonces se muestra "No hay tarifas para los filtros seleccionados".

#### Scenario: CP-032-04 Intentar consultar las tarifas sin permiso

- **GIVEN** Dado que un veterinario inició sesión.
- **WHEN** Cuando intenta abrir el catálogo de tarifas.
- **THEN** Entonces se muestra "No tiene permisos para esta acción" y no se muestran importes.
