## 1. Modelo de datos

- [x] 1.1 Agregar los estados `PARTIALLY_RECEIVED` y `RECEIVED`, `receivedQuantity` y las relaciones en `prisma/schema/suppliers.prisma`, `inventory.prisma` e `identity.prisma`.
- [x] 1.2 Crear `20261202100000_add_purchase_order_receipts` con el enum, la columna, las dos tablas, índices, FKs y el vínculo del movimiento.

## 2. Backend

- [x] 2.1 `config/permissions/purchase-orders.permissions.ts` con `purchase-orders:receive`; Bodeguero con `read` y `receive`; specs de RBAC actualizadas.
- [x] 2.2 `services/purchase-order-receipt-input.ts` + spec (línea, duplicados, cantidad entera, lote y fecha).
- [x] 2.3 Repositorio: orden recibible, transacción de lote, existencias, movimiento, cantidades y estado; consulta de recepciones.
- [x] 2.4 Servicio y controlador: validación de lo pendiente, estados `409`, recepción `201` y consulta de recepciones.
- [x] 2.5 `test/purchase-orders/purchase-order-receipts.e2e-spec.ts`: cinco escenarios, trazabilidad, 401 y 403.

## 3. Frontend

- [x] 3.1 Tipos, API y `schemas/purchase-order-receipt.ts` + test.
- [x] 3.2 Página de recepción con validación por línea + test.
- [x] 3.3 Consulta con cantidades recibidas/pendientes, historial de recepciones, enlace y ruta protegida.

## 4. Documentación y verificación

- [x] 4.1 Actualizar la historia 28 y el diagrama de clases.
- [x] 4.2 Ejecutar tests, typecheck y lint de API y frontend.
- [ ] 4.3 Ejecutar los escenarios manualmente contra Docker Compose con el Bodeguero.
