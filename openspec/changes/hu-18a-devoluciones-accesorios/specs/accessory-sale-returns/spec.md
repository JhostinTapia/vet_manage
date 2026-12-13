## ADDED Requirements

### Requirement: Vincular la devolución con una venta confirmada

El sistema MUST registrar la devolución de cliente contra la línea de la venta confirmada que identifica al accesorio y al lote. El bodeguero autorizado indica cantidad, motivo y estado físico. El registro MUST conservar las unidades vendidas originales.

#### Scenario: Devolución parcial o total (1 y 2)

- **WHEN** el bodeguero confirma 2 de 5 collares aptos con motivo «Producto no utilizado», o las 3 de 3 correas aptas con motivo «Devolución del cliente»
- **THEN** se guarda la cantidad y el motivo contra el detalle y lote correspondientes, quedan respectivamente 3 o 0 unidades pendientes y se muestra «Devolución registrada correctamente».

#### Scenario: Venta inexistente o no confirmada (6)

- **WHEN** se solicita la devolución de una venta inexistente, pendiente de pago o rechazada
- **THEN** se rechaza con «Debe seleccionar una venta confirmada».

### Requirement: Respetar las unidades pendientes por línea

El sistema MUST aceptar cantidades enteras positivas hasta el saldo disponible para devolver. El saldo se calcula sobre lo vendido en esa línea y las devoluciones anteriores completadas. Una solicitud rechazada MUST conservar las existencias y los registros anteriores sin crear movimientos ni devoluciones.

#### Scenario: Cantidad superior al saldo (5)

- **WHEN** se solicitan 3 unidades de una línea con 5 vendidas y 3 ya devueltas
- **THEN** se conservan las 2 pendientes y se muestra «La cantidad supera las unidades pendientes de devolución».

#### Scenario: Cantidad inválida (7)

- **WHEN** se intenta devolver 0, −2 o 1,5 unidades
- **THEN** se muestra «La cantidad debe ser un número entero mayor que cero».

#### Scenario: Devolución repetida (9)

- **WHEN** se intenta devolver 1 unidad de una línea cuyas 2 unidades vendidas ya se devolvieron
- **THEN** se muestra «No existen unidades pendientes de devolución».

### Requirement: Identificar los datos obligatorios

El sistema MUST indicar qué datos faltan antes de registrar una devolución.

#### Scenario: Datos incompletos (8)

- **WHEN** falta la venta, el producto o lote asociado, la cantidad, el motivo o el estado físico
- **THEN** se identifican los campos pendientes y se conservan las existencias y el saldo por devolver.
