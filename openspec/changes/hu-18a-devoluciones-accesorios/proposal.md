# HU-18a · Registro de devoluciones de accesorios

## Why

Una misma línea de venta puede originar varias devoluciones parciales. Para aceptar la siguiente, el bodeguero necesita conocer las unidades todavía pendientes de esa venta y lote, incluso si hay otras ventas del mismo accesorio.

## What Changes

- Diseñar el registro de la cantidad, el motivo y el estado físico contra una línea de venta confirmada de HU-08a.
- Definir cómo distinguir una devolución parcial válida, una cantidad excesiva y una devolución repetida por saldo agotado.
- Preparar las pruebas de los escenarios 1, 2, 5, 6, 7, 8 y 9 de RF-11 y RF-16. Elías desarrolla esta parte en Sprint 3 y Esteban revisa las pruebas.

## Capabilities

### New Capabilities

- `accessory-sale-returns`: registro y validación de devoluciones de accesorios por línea de venta.

## Impact

El registro aprovecha el detalle de venta, el lote y el modelo de devoluciones ya presentes en inventario. HU-18b completa la decisión de reposición según estado, la restricción de categoría y la consulta del movimiento.

[Historia y criterios de aceptación](../../../docs/modulo-3-Tienda-productos/historias-usuario/18a-devoluciones-de-accesorios.md)
