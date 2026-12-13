# HU-19b · Baja de productos por vencimiento

| Campo | Descripción |
| --- | --- |
| Historia de origen | HU-19 · Baja de productos por daño, pérdida o vencimiento |
| Actor | Bodeguero |
| Requerimientos vinculados | RF-11, RF-16 |
| Módulo responsable | Tienda de Productos |
| Dependencias | HU-12, HU-19a |
| Estimación | 3 puntos de historia |
| Sprint | Sprint 3 |
| Responsable | Walter |
| Revisa las pruebas | Andersson |

## Historia de usuario

> Como bodeguero, quiero registrar la baja de unidades de lotes ya vencidos, para retirarlas de las existencias disponibles y conservar el motivo y la trazabilidad del movimiento.

## Criterios de aceptación aplicables de HU-19

### Escenario 3: Registrar una baja por vencimiento

```gherkin
Dado que existe un lote cuya fecha de caducidad ya pasó y que tiene 8 unidades disponibles
Cuando el bodeguero selecciona el lote, ingresa 3 unidades, elige el motivo «Vencimiento» y confirma la baja
Entonces el sistema deja 5 unidades disponibles y retira las 3 unidades de la disponibilidad para la venta
Y registra el movimiento con el motivo «Vencimiento».
```

### Escenario 4: Impedir la baja por vencimiento de un lote no vencido

```gherkin
Dado que existe un lote cuya fecha de caducidad es posterior a la fecha actual
Cuando el bodeguero intenta registrar una baja con el motivo «Vencimiento»
Entonces el sistema rechaza la operación, informa que el lote todavía no ha caducado y mantiene las existencias sin cambios.
```

### Escenario 10 (comprobación parcial): Registrar la trazabilidad de una baja por vencimiento

```gherkin
Dado que se confirmó una baja por vencimiento
Cuando se comprueba el movimiento guardado por el sistema
Entonces quedan registrados el producto, el lote, la cantidad, el motivo «Vencimiento», los saldos anterior y resultante, la fecha, la hora y el usuario responsable.
```

La consulta de estos datos desde el historial se verificará con HU-05a.

## Tareas de desarrollo

### Diseño

- Adaptar el formulario de HU-19a para ofrecer el motivo «Vencimiento».
- Definir la comprobación de la fecha de caducidad del lote frente a la fecha actual.
- Diseñar la respuesta cuando se intente dar de baja un lote que todavía no está vencido.
- Conservar los campos de trazabilidad implementados en HU-19a.

### Implementación y pruebas

- Implementar el registro de bajas por vencimiento sobre la base de HU-19a.
- Aceptar el motivo «Vencimiento» únicamente para lotes cuya fecha de caducidad ya pasó.
- Descontar solo las unidades dadas de baja y registrar el movimiento.
- Reutilizar las validaciones de cantidades, existencias y cancelación de HU-19a.
- Probar los escenarios 3 y 4 y comprobar la trazabilidad del escenario 10 de HU-19.

## Resultado esperado

El bodeguero puede dar de baja unidades por vencimiento únicamente de lotes caducados. Las existencias de los lotes vigentes no se alteran y cada baja conserva su movimiento y trazabilidad.
