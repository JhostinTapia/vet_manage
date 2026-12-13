# HU-13 · Configuración de promociones (backend)

## Contrato

- `POST /api/v1/inventory/promotions` registra una promoción para un lote.
- `GET /api/v1/inventory/batches/:id/promotions` lista las promociones del lote.
- El registro requiere `inventory:configure-promotions`; el catálogo inicial concede este permiso al Gerente. La consulta requiere `inventory:read`.
- Las fechas viajan como `YYYY-MM-DD`, se validan como días calendario UTC y los períodos son inclusivos.
- El sistema serializa altas del mismo lote bloqueando su fila dentro de una transacción antes de consultar períodos superpuestos. Esto impide que dos solicitudes concurrentes de la API registren promociones solapadas.

## Compatibilidad con el esquema anterior

La relación anterior guardaba `promotion_id` en `batches`, permitiendo que varios lotes apuntasen a una misma fila de promoción. La nueva relación guarda `batch_id` en `promotions`, para que un lote pueda conservar distintos períodos históricos o futuros.

La migración traslada cada asociación. Si una promoción anterior estaba relacionada con varios lotes, crea una copia con los mismos porcentaje, fechas y precio por cada asociación adicional. Las filas antiguas que no estuvieran asociadas a ningún lote se conservan con `batch_id = NULL`; las promociones nuevas de HU-13 siempre se crean con un lote. No se borran promociones ni asociaciones.

## Precio de referencia y HU-21

`promotionalPrice` se conserva por compatibilidad con el esquema existente y se calcula al configurar la promoción a partir del precio unitario actual y el porcentaje, con aritmética decimal y redondeo a dos decimales. Es un precio de referencia capturado al configurar; HU-13 no lo aplica a ventas ni modifica el POS. HU-21 decidirá cómo determinar y persistir el descuento efectivo de una venta.

La migración no se aplica automáticamente durante la generación de Prisma ni las pruebas unitarias. Debe desplegarse mediante el flujo normal de migraciones sobre el entorno autorizado.
