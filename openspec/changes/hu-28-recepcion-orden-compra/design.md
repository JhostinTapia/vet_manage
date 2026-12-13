## Modelo

- `PurchaseOrderStatus` agrega `PARTIALLY_RECEIVED` y `RECEIVED`.
- `PurchaseOrderItem.receivedQuantity Int @default(0)`: lo pendiente es `quantity - receivedQuantity`. Se evita calcularlo con sumas de recepciones para mantener las consultas simples y permitir el control de concurrencia.
- `PurchaseOrderReceipt`: `purchaseOrderId` (FK `Cascade`), `receivedAt`, `userId` (FK `Restrict`).
- `PurchaseOrderReceiptItem`: `receiptId` (FK `Cascade`), `purchaseOrderItemId` (FK `Restrict`), `batchId` (FK `Restrict`), `quantity`.
- `InventoryMovement.purchaseOrderReceiptItemId` opcional (FK `SetNull`): el movimiento `ENTRADA` conserva su vínculo con la recepción; si se elimina el detalle, el movimiento histórico permanece.

## Flujo de recepción

1. `RegisterPurchaseOrderReceiptDto` acepta `items` con `@Allow()`, como en HU-02/HU-27, y `validatePurchaseOrderReceiptInput` indica la línea y el dato a corregir.
2. Datos inválidos → `400` sin consultar la base.
3. Orden inexistente → `404`; ya recibida o en estado no recibible → `409`.
4. La cantidad debe ser un entero mayor que cero y no superar lo pendiente; si lo supera → `400` indicando cuántas unidades quedan.
5. Cada línea exige código de lote y fecha de caducidad real. El modelo no define control por lote por producto, por lo que se exigen siempre (igual que HU-02).
6. Una transacción `ReadCommitted`:
   - Vuelve a leer la orden y valida el estado.
   - Crea la recepción y, por línea: lote con `initialQuantity = availableQuantity = cantidad`, incremento de `products.stock`, movimiento `ENTRADA` (saldo del lote 0 → cantidad) y actualización condicional de `receivedQuantity`.
   - Recalcula el estado: `RECEIVED` si no queda pendiente; `PARTIALLY_RECEIVED` en caso contrario.
7. La actualización condicional `receivedQuantity <= quantity - cantidad` evita que dos recepciones simultáneas superen lo pendiente; si falla, responde `409`.
8. El movimiento lleva el motivo «Recepción de la orden de compra OC-NNNNNN» y el código del lote en la observación.

## Frontend

- La consulta muestra cantidad, recibida y pendiente, el historial de recepciones y el botón «Registrar recepción» para órdenes pendientes o parcialmente recibidas.
- El formulario solo envía líneas con cantidad escrita; una línea vacía significa que ese producto aún no se recibe.
- La validación del cliente repite cantidad entera, tope pendiente, código y fecha; los errores de la API «Producto N: …» se ubican en la línea enviada N.

## Migración

`20261202100000_add_purchase_order_receipts` agrega los valores del enum, `received_quantity`, las dos tablas, sus índices y FKs, y el vínculo del movimiento. Se aplica con `prisma migrate deploy` cuando la base temporal del repositorio no permite `migrate dev`.
