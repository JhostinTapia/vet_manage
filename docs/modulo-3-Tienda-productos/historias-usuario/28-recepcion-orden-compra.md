# HU-28 – Registrar la recepción de una orden de compra

## Información general

| Campo | Información |
|---|---|
| Nombre | Registrar la recepción de una orden de compra |
| Número | HU-28 |
| Actor | Bodeguero |
| Requerimientos vinculados | RF-02, RF-03; recepción de órdenes y movimientos de entrada |
| Módulo responsable | Tienda / Inventario |
| Dependencias | HU-27 |
| Estimación | 8 puntos |

## Descripción

Como bodeguero, quiero registrar las cantidades recibidas de una orden y asociarlas con sus lotes y fechas de caducidad cuando corresponda, para actualizar las existencias y conservar la trazabilidad de la recepción.

## Criterios de aceptación (Gherkin)

**Escenario: Recibir una orden completa**

- Dado que existe una orden pendiente y el bodeguero registra las cantidades recibidas
- Cuando confirma la recepción con los datos de lote requeridos
- Entonces el sistema actualiza las existencias, registra el movimiento de entrada asociado a la orden y cambia su estado a “Recibida”.

**Escenario: Registrar una recepción parcial**

- Dado que se recibe una cantidad menor a la pendiente de uno o más productos
- Cuando el bodeguero confirma la recepción
- Entonces el sistema actualiza las existencias solo con las cantidades recibidas y cambia el estado de la orden a “Parcialmente recibida”.

**Escenario: Completar una recepción parcial**

- Dado que una orden está parcialmente recibida y aún tiene cantidades pendientes
- Cuando el bodeguero registra una nueva recepción dentro de las cantidades pendientes
- Entonces el sistema actualiza las existencias y marca la orden “Recibida” cuando ya no queden cantidades pendientes.

**Escenario: Rechazar una cantidad inválida**

- Dado que la cantidad ingresada es igual o menor que cero, o supera la cantidad pendiente
- Cuando el bodeguero intenta confirmar la recepción
- Entonces el sistema rechaza el registro e indica cuánto queda pendiente.

**Escenario: Validar los datos del lote**

- Dado que el producto requiere control por lote o fecha de caducidad
- Cuando el bodeguero registra su recepción
- Entonces el sistema exige los datos requeridos y no confirma la recepción mientras falten.

## Implementación

**Modelo de datos** (`prisma/schema/suppliers.prisma`, `inventory.prisma`, `identity.prisma`; migración `20261202100000_add_purchase_order_receipts`)

| Entidad | Campos principales |
|---|---|
| `PurchaseOrderStatus` | Se agregan `PARTIALLY_RECEIVED` = «Parcialmente recibida» y `RECEIVED` = «Recibida». |
| `PurchaseOrderItem` (`purchase_order_items`) | `receivedQuantity` (acumulado de lo recibido) para calcular lo pendiente por producto. |
| `PurchaseOrderReceipt` (`purchase_order_receipts`) | `purchaseOrderId`, `receivedAt`, `userId`; conserva quién y cuándo recibió. |
| `PurchaseOrderReceiptItem` (`purchase_order_receipt_items`) | `receiptId`, `purchaseOrderItemId`, `batchId`, `quantity`; vincula cada cantidad con su lote. |
| `InventoryMovement` (`inventory_movements`) | `purchaseOrderReceiptItemId` opcional vincula el movimiento `ENTRADA` con la recepción. |

**API** (módulo `purchase-orders`)

| Método y ruta | Permiso | Descripción |
|---|---|---|
| `POST /api/v1/purchase-orders/:id/receipts` | `purchase-orders:receive` | Registra una recepción parcial o completa y devuelve la orden actualizada. |
| `GET /api/v1/purchase-orders/:id/receipts` | `purchase-orders:read` | Lista las recepciones con cantidades, lotes y usuario. |

`purchase-orders:receive` y `purchase-orders:read` se asignan al Bodeguero; el Gerente conserva `purchase-orders:create` y `purchase-orders:read`. El Superadministrador de pruebas los recibe automáticamente.

**Reglas**

- Solo se reciben órdenes en estado `PENDING` o `PARTIALLY_RECEIVED`; una orden `RECEIVED` responde `409` «La orden de compra ya fue recibida».
- Cada línea lleva `purchaseOrderItemId`, `quantity`, `batchCode` y `expirationDate`; la fecha debe ser una fecha real.
- La cantidad debe ser un entero mayor que cero y no superar lo pendiente; si lo supera responde `400` «Producto N: la cantidad recibida supera lo pendiente (quedan X unidades por recibir)».
- El producto debe pertenecer a la orden, estar activo y cada lote exige código y fecha de caducidad. El modelo actual no tiene un indicador de control por lote por producto, por lo que **se exigen siempre** los datos de lote, igual que en la entrada de lotes de HU-02.
- Una transacción `ReadCommitted` crea el lote, incrementa el stock solo con la cantidad recibida, registra el movimiento `ENTRADA`, acumula `receivedQuantity` y actualiza el estado de la orden. La actualización condicional de `receivedQuantity` evita que dos recepciones simultáneas superen lo pendiente.
- El motivo del movimiento es «Recepción de la orden de compra OC-NNNNNN» y queda vinculado a la recepción mediante `purchaseOrderReceiptItemId`.
- El estado final es `RECEIVED` cuando ningún producto tiene cantidades pendientes; en caso contrario queda `PARTIALLY_RECEIVED`.
- `PurchaseOrdersService.hasPendingOrders` considera pendientes las órdenes `PENDING` y `PARTIALLY_RECEIVED` para la desactivación de proveedores de HU-26.

**Frontend** (`Inventario › Órdenes de compra`)

- La consulta de la orden muestra cantidad, recibida y pendiente por producto, el historial de recepciones con lote, caducidad y usuario, y el enlace «Registrar recepción» cuando corresponde.
- `/inventory/purchase-orders/:id/receive` permite escribir la cantidad de cada producto y exige el código de lote y la fecha de caducidad de las líneas con cantidad. Una línea vacía no se envía.
- Los estados se muestran como «Pendiente», «Parcialmente recibida» y «Recibida».

## Datos demo para prueba manual

Ejecuta `make up-seed` para cargar los datos demo. El seed crea el proveedor «Proveedor demo HU-28» y mantiene una orden pendiente con productos demo; si ya existe una orden abierta o parcialmente recibida, no crea otra. Si completas la orden, vuelve a ejecutar `make up-seed` para crear una nueva orden pendiente.

## Resultados de los escenarios de aceptación

Verificados con las pruebas automatizadas de API (`test/purchase-orders/purchase-order-receipts.e2e-spec.ts`) y de interfaz, sin ejecutar el flujo manual contra Docker Compose en esta entrega.

| Escenario | Resultado |
|---|---|
| Recibir una orden completa | ✅ `201` «Recepción registrada correctamente»: estado `RECEIVED`, existencias 40 → 50 y 5 → 8, dos lotes y dos movimientos `ENTRADA` vinculados a la recepción. |
| Registrar una recepción parcial | ✅ Estado `PARTIALLY_RECEIVED`; existencias 40 → 44 y 5 → 6 solo con lo recibido; lo pendiente queda 6 y 2. |
| Completar una recepción parcial | ✅ La segunda recepción completa lo pendiente y deja la orden `RECEIVED` con existencias 50 y 8 y dos recepciones registradas. |
| Rechazar una cantidad inválida | ✅ Cantidad `0` o negativa → `400` «Producto 1: la cantidad recibida debe ser un número entero mayor que cero»; cantidad `11` con 10 pendientes → `400` «(quedan 10 unidades por recibir)». Sin cambios de stock, movimientos ni recepciones. |
| Validar los datos del lote | ✅ Sin código de lote, sin fecha o con `2027-02-30` → `400`; no se confirma la recepción. |

Control de acceso: Bodeguero con `purchase-orders:read` y `purchase-orders:receive`; sin sesión `401`, sin `purchase-orders:receive` `403`.
