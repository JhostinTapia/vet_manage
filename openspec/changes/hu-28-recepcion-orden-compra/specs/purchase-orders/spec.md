## Purpose

Recepción de órdenes de compra del Módulo 3 (Tienda): el Bodeguero registra cantidades recibidas, lotes y fechas de caducidad, actualiza existencias y conserva la trazabilidad.

## ADDED Requirements

### Requirement: Registrar la recepción de una orden
El sistema SHALL permitir a un usuario con `purchase-orders:receive` registrar cantidades recibidas para una orden `PENDING` o `PARTIALLY_RECEIVED`, crear el lote de cada producto recibido, actualizar las existencias solo con esas cantidades y registrar un movimiento `ENTRADA` vinculado a la recepción.

#### Scenario: Recibir una orden completa
- **WHEN** el Bodeguero envía `POST /api/v1/purchase-orders/:id/receipts` con las cantidades pendientes y los datos de lote
- **THEN** el sistema responde 201, actualiza las existencias, registra los movimientos de entrada y deja la orden `RECEIVED`

#### Scenario: Registrar una recepción parcial
- **WHEN** una o más cantidades son menores que lo pendiente
- **THEN** el sistema actualiza las existencias solo con lo recibido y deja la orden `PARTIALLY_RECEIVED`

#### Scenario: Completar una recepción parcial
- **WHEN** se registra una nueva recepción dentro de lo pendiente de una orden `PARTIALLY_RECEIVED`
- **THEN** el sistema actualiza las existencias y marca la orden `RECEIVED` cuando no queden cantidades pendientes

#### Scenario: Usuario sin permiso
- **WHEN** un usuario sin `purchase-orders:receive` intenta registrar una recepción
- **THEN** el sistema responde 403 y no modifica existencias ni la orden

### Requirement: Rechazar cantidades inválidas
El sistema SHALL rechazar la recepción, sin modificar existencias, cuando una cantidad sea igual o menor que cero o supere lo pendiente, e indicar cuántas unidades quedan pendientes.

#### Scenario: Cantidad inválida
- **WHEN** una línea tiene cantidad `0`, negativa, decimal o mayor que lo pendiente
- **THEN** el sistema responde 400 indicando la línea y, cuando corresponde, «quedan N unidades por recibir»

#### Scenario: Orden ya recibida
- **WHEN** la orden está en estado `RECEIVED`
- **THEN** el sistema responde 409 «La orden de compra ya fue recibida»

### Requirement: Validar los datos del lote
El sistema SHALL exigir el código del lote y una fecha de caducidad válida en cada línea recibida, y SHALL NOT confirmar la recepción mientras falte alguno.

#### Scenario: Faltan datos del lote
- **WHEN** una línea con cantidad no tiene código de lote o fecha de caducidad válida
- **THEN** el sistema responde 400 indicando la línea y el dato faltante, sin actualizar existencias ni la orden

### Requirement: Consultar las recepciones
El sistema SHALL permitir a un usuario con `purchase-orders:read` consultar las recepciones de una orden con fecha, usuario, cantidades, lotes y fechas de caducidad.

#### Scenario: Consultar la trazabilidad
- **WHEN** el Bodeguero solicita `GET /api/v1/purchase-orders/:id/receipts`
- **THEN** el sistema responde 200 con las recepciones registradas y sus detalles
