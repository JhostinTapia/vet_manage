# Diseño de HU-18a

## Registro asociado a la venta

El punto de partida es una venta de HU-08a. El bodeguero elige la línea que contiene el accesorio y el lote vendidos. El formulario muestra el producto, el código de lote y las unidades vendidas, devueltas y pendientes. Cantidad, motivo y estado físico se completan antes de confirmar. Al guardar, se muestra el saldo pendiente que devuelve el servidor.

El backend puede reutilizar `Sale`, `SaleDetail` y `ProductReturn`. El detalle ya relaciona venta, producto y lote. Al recibir la venta y la línea seleccionadas, el servidor debe verificar su relación y tomar de la línea el producto y el lote. Una línea que pertenece a otra venta invalida la operación. El listado actual de ventas muestra cantidades vendidas y el código de lote, pero una devolución requiere además consultar el estado de la venta y lo ya devuelto para esa línea.

| Dato | Decisión de diseño |
| --- | --- |
| Venta confirmada | En HU-08a corresponde a `Sale.status = PAID`. El modelo actual también representa `PENDING`. El criterio incluye ventas rechazadas, aunque hoy ese estado carece de representación en `SaleStatus`. |
| Unidades pendientes | Restar a `SaleDetail.quantity` la suma de las devoluciones de cliente ya completadas (`DEVUELTO`) contra ese mismo detalle. |
| Cantidad | Validar que sea un entero mayor que cero. Si el saldo es cero, usar el mensaje del escenario 9. Si hay saldo positivo y la cantidad lo supera, usar el del escenario 5. |
| Motivo | Guardar el texto ingresado, quitando espacios exteriores. Si queda vacío, identificar el campo motivo. |
| Estado físico | Solicitarlo expresamente. `ProductReturn.status` indica el avance del trámite y `ProductReturn.type` su origen. Para implementar el registro hay que conservar por separado el estado físico recibido. |
| Registro confirmado | Guardar la devolución como devolución de cliente, asociada al detalle y a su lote. Las unidades vendidas originales se conservan. Recalcular el saldo al confirmar y proteger la línea en la misma transacción para que dos solicitudes simultáneas no devuelvan las mismas unidades disponibles. |

## Contrato del backend

Las dos rutas requieren sesión y el permiso `inventory:register-sale-return`. El catálogo lo asigna al Bodeguero y al Superadministrador de pruebas. La migración respeta las asignaciones personalizadas de roles.

| Operación | Solicitud | Respuesta |
| --- | --- | --- |
| Consultar una venta | `GET /api/v1/inventory/sales/{saleId}/returnable-items` | `200` con `data.saleId` e `items` dentro de `data`. Cada línea activa de Accesorios incluye identificadores de línea, producto y lote, nombre del producto, código de lote y cantidades vendida, devuelta y pendiente. Las líneas agotadas muestran cero. |
| Registrar | `POST /api/v1/inventory/sale-returns` | `201` con el mensaje de éxito, el registro guardado y `remainingQuantity` para esa línea. |

Ejemplo del cuerpo del registro. Los dos identificadores deben corresponder a la venta de prueba y a uno de sus detalles.

~~~json
{
  "saleId": "65f68fc8-7175-4f6d-9d57-484152965cc2",
  "saleDetailId": "614fe917-1f5b-4771-878d-ffbb25ce6940",
  "quantity": 2,
  "reason": "Producto no utilizado",
  "condition": "Apto para venta"
}
~~~

El estado admite «Apto para venta» y «No apto para venta». Se conserva junto con el motivo, el lote y el usuario de la sesión. La reposición física según el estado corresponde a HU-18b. Las devoluciones históricas con estado físico o responsable desconocido conservan sus valores nulos y cuentan para el saldo si ya se completaron.

Al confirmar, el formulario envía un UUID v4 en la cabecera `Idempotency-Key`. Si se pierde la respuesta, el botón «Reintentar devolución» reutiliza los datos y la clave. El servidor devuelve el registro original con el saldo pendiente actual. Una nueva devolución parcial utiliza otra clave.

Ante un dato inválido se devuelve `400`. Los campos pendientes aparecen en `errors`. Un exceso, saldo agotado o reutilización de una clave con otros datos devuelve `409`. La falta de sesión devuelve `401` y la falta del permiso devuelve `403`.

## Pruebas del registro

Preparar cada fila por separado en el entorno local. Usar al bodeguero con permiso, accesorios de la categoría indicada y los demás campos válidos, salvo el dato que se esté probando. Después de cada rechazo comprobar el número de devoluciones de la línea, el total ya devuelto, las existencias y el número de movimientos frente a sus valores anteriores.

Los identificadores siguientes son locales a la HU-18a. La prioridad propuesta es alta para los casos de registro y validación, y crítica para los que podrían duplicar devoluciones o permitir el registro sin autorización.

| ID local | Escenario HU-18 | Nombre del caso | Precondición y datos | Pasos | Resultado esperado | Prioridad |
| --- | --- | --- | --- | --- | --- | --- |
| CP-HU18a-01 | 1 | Registrar una parcial | Venta confirmada de 5 collares, lote L-001, sin devoluciones. | 1. Consultar la línea. 2. Confirmar 2 aptos con motivo «Producto no utilizado». 3. Volver a consultarla. | Una devolución por 2, vinculada a la línea, lote y bodeguero. Motivo guardado, saldo pendiente 3 y mensaje «Devolución registrada correctamente». | Alta |
| CP-HU18a-02 | 2 | Devolver el total | Venta confirmada de 3 correas, lote L-002, sin devoluciones. | 1. Elegir la línea. 2. Devolver las 3 aptas con motivo «Devolución del cliente». 3. Consultar el saldo. | Una devolución por 3 con ese motivo, saldo pendiente 0 y mensaje de éxito. | Alta |
| CP-HU18a-03 | 1, 2, 5 | Completar dos parciales válidas | Se vendieron 5 y ya se devolvieron 3. | 1. Confirmar 1 unidad. 2. Confirmar otra con el mismo motivo como una operación nueva. | Se guardan ambas devoluciones. El saldo pasa de 2 a 1 y luego a 0. Otras ventas del producto conservan su saldo. | Alta |
| CP-HU18a-04 | 5 | Rechazar el exceso | Se vendieron 5 y ya se devolvieron 3. | 1. Solicitar 3 más. 2. Consultar la línea. | Siguen pendientes 2 y aparece «La cantidad supera las unidades pendientes de devolución». | Alta |
| CP-HU18a-05 | 6 | Exigir venta confirmada | Una venta inexistente y una pendiente de pago. | 1. Consultar cada venta. 2. Intentar registrar la devolución. 3. Probar además un estado rechazado en la regla de validación. | «Debe seleccionar una venta confirmada» y ningún registro nuevo. El estado rechazado se simula en la prueba unitaria porque el modelo de ventas representa pagada y pendiente. | Alta |
| CP-HU18a-06 | 7 | Rechazar cantidades inválidas | Venta confirmada con 5 pendientes. | 1. Enviar por separado 0, −2 y 1,5. 2. Consultar la línea. | En cada intento aparece «La cantidad debe ser un número entero mayor que cero». Siguen pendientes 5. | Alta |
| CP-HU18a-07 | 8 | Identificar campos pendientes | Datos válidos del caso 01. | 1. Omitir por turno venta, línea, cantidad, motivo y estado. 2. Enviar el motivo con solo espacios. 3. Omitir varios campos a la vez. | Se identifican los campos pendientes. La línea identifica al producto y al lote. Los registros y saldos anteriores se conservan. | Alta |
| CP-HU18a-08 | 8 | Rechazar una línea ajena | Dos ventas confirmadas del mismo accesorio. | 1. Usar el ID de la primera venta y la línea de la segunda. 2. Confirmar. | Se solicita el producto y el lote de la venta. Ambas líneas conservan sus saldos. | Alta |
| CP-HU18a-09 | 9 | Rechazar una devolución repetida | Se devolvieron todas las unidades de la línea. | 1. Intentar devolver 1 unidad más. 2. Contar los registros de la línea. | «No existen unidades pendientes de devolución». El saldo sigue en 0 y el número de registros se conserva. | Crítica |
| CP-HU18a-10 | 5, 9 | Proteger la última unidad | Queda 1 unidad por devolver. | 1. Enviar al mismo tiempo dos confirmaciones de 1. 2. Consultar los registros. | Una respuesta de éxito y un rechazo por saldo agotado. Una sola devolución adicional y saldo 0. | Crítica |
| CP-HU18a-11 | 1, 9 | Reintentar la misma parcial | Venta de 5, devolución de 2 con identificador de solicitud. | 1. Confirmar. 2. Reenviar la misma solicitud con la misma clave. 3. Reutilizar la clave cambiando la cantidad a 1. | El reintento devuelve el identificador del registro original. Se rechaza el cambio de cantidad con esa clave. Siguen pendientes 3. | Crítica |
| CP-HU18a-12 | Actor y permiso | Restringir el registro al bodeguero autorizado | Venta confirmada. Sesiones de prueba de bodeguero, cajero, gerente y veterinario. | 1. Consultar y registrar sin sesión. 2. Repetir con los roles sin permiso. 3. Consultar con el bodeguero. | Sin sesión se recibe 401. Los roles sin permiso reciben 403. El bodeguero autorizado puede consultar la venta. | Crítica |

Los importes de venta y el total de otras líneas pueden verificarse en la venta original. Los resultados de existencias para los dos casos aptos están descritos en la [historia](../../../docs/modulo-3-Tienda-productos/historias-usuario/18a-devoluciones-de-accesorios.md) para la integración con HU-18b.

## Orden de implementación y entorno

El bodeguero abre «Devoluciones de accesorios» desde Inventario o selecciona «Registrar devolución» en el detalle del historial de ventas. También puede consultar una venta anterior usando su ID completo.

El entorno de desarrollo del repositorio arranca con `docker compose up -d`. La API usa `DATABASE_URL` y `JWT_SECRET` y escucha en `http://localhost:3080/api/v1`. La interfaz usa `VITE_API_URL` y se sirve en `http://localhost:5174`.

### Verificación del backend · 2 de diciembre de 2026

Pasaron las [16 pruebas de las reglas](../../../vet-manage-api/src/modules/sales/services/sale-return-input.spec.ts) y las [10 pruebas HTTP con PostgreSQL](../../../vet-manage-api/test/inventory/sale-returns.postgres.e2e-spec.ts). Estas últimas prueban el controlador, los permisos y la persistencia, con la identidad de la sesión simulada. Incluyen dos solicitudes concurrentes sobre la última unidad, el reintento de una parcial y una venta creada con el servicio real de HU-08a.

Desde `vet-manage-api`, ejecutar `npm test -- sale-return-input`. Para las pruebas HTTP, configurar `INVENTORY_TEST_DATABASE_URL` con una base exclusiva de pruebas que contenga el esquema actualizado y ejecutar `npm run test:e2e -- sale-returns.postgres`.

La compilación y las 1002 pruebas unitarias del backend pasaron. Tras separar la validación de datos inválidos del rechazo por vencimiento de un lote vigente, pasaron las 98 pruebas de integración de inventario.

### Verificación de la interfaz · 2 de diciembre de 2026

Pasaron las 632 pruebas del frontend. Las [pruebas del formulario](../../../vet-manage-frontend/src/modules/inventory/pages/sale-return-page.test.tsx) verifican la devolución parcial y total, el exceso, la venta pendiente, las cantidades inválidas, los datos obligatorios y el saldo agotado. También verifican la cancelación, el cambio de saldo por otra devolución, el reintento con la misma clave y el acceso según el permiso.

En Chrome, con una sesión de bodeguero y una venta local de prueba de 5 unidades, se abrió el formulario desde el historial. Se devolvieron 2 unidades aptas, quedaron 3 pendientes y se comprobó ese saldo al recargar. Al devolver las últimas 3 como «No apto para venta», el saldo llegó a 0 y el formulario bloqueó otro registro. En PostgreSQL quedaron dos devoluciones del mismo lote y usuario. El lote conservó sus 20 unidades físicas. El formulario se comprobó a 1280 y 390 píxeles de ancho y después se retiraron los datos de prueba.
