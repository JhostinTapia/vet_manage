## Why

HU-27 registra órdenes de compra sin modificar existencias. El Bodeguero necesita registrar lo recibido, con sus lotes y fechas de caducidad, para actualizar el inventario y conservar la trazabilidad hasta completar la orden.

## What Changes

- Nuevos estados de orden `PARTIALLY_RECEIVED` y `RECEIVED`, y `receivedQuantity` en cada detalle.
- Tablas `purchase_order_receipts` y `purchase_order_receipt_items`, y vínculo opcional del movimiento de entrada con la recepción.
- Permiso `purchase-orders:receive`, asignado al Bodeguero junto con `purchase-orders:read`.
- `POST /purchase-orders/:id/receipts` y `GET /purchase-orders/:id/receipts`.
- Pantalla de recepción y trazabilidad visible en la consulta de la orden.

## Impact

- API: `purchase-orders` (servicio, repositorio, controlador, validación), RBAC y migración `20261202100000_add_purchase_order_receipts`.
- Frontend: `purchase-orders` (tipos, API, esquema, páginas y ruta protegida).
- HU-26: `hasPendingOrders` considera también las órdenes parcialmente recibidas.
