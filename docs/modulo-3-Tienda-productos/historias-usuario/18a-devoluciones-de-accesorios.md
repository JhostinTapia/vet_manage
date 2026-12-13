# HU-18a · Devoluciones de accesorios, parte 1

| Campo | Descripción |
| --- | --- |
| Historia de origen | HU-18 · Devoluciones de accesorios |
| Actor | Bodeguero con permiso para registrar devoluciones |
| Requerimientos vinculados | RF-11, RF-16 |
| Módulo responsable | Tienda de Productos |
| Dependencia | HU-08a · Registro de ventas, parte 1 |
| Sprint y estimación | Sprint 3 · 8 puntos |
| Responsable | Elías |
| Revisa las pruebas | Esteban |

Como bodeguero, quiero registrar cuántas unidades de un accesorio devuelve el cliente y por qué, vinculándolas con el producto y el lote de la venta confirmada, para saber cuántas unidades de esa venta todavía se pueden devolver.

## Registro

1. El bodeguero selecciona la venta y la línea que identifica el accesorio y su lote.
2. El formulario muestra las unidades vendidas, las ya devueltas y las pendientes de esa línea.
3. El bodeguero ingresa la cantidad, escribe el motivo, indica el estado físico del producto y confirma.
4. El sistema comprueba de nuevo la venta y el saldo, guarda la devolución vinculada a la línea y muestra «Devolución registrada correctamente».

El saldo pendiente se calcula por línea de venta: unidades vendidas menos unidades ya devueltas. Si se vendieron 5 y ya se devolvieron 3, el cliente puede devolver 1 o 2 más. Otra venta del mismo producto y las existencias actuales del lote tienen sus propios saldos.

## Criterios de aceptación

Se conserva la numeración de la HU-18 original. En cada escenario, el bodeguero tiene sesión iniciada y permiso para registrar devoluciones. Cada rechazo conserva la venta, las existencias y las devoluciones anteriores, sin crear una devolución ni un movimiento.

### Escenario 1 · Registrar una devolución parcial

~~~gherkin
Dado que se vendieron 5 unidades de «Collar para perro», categoría «Accesorios», lote «L-001», en una venta confirmada sin devoluciones previas
Cuando el bodeguero devuelve 2 unidades de esa línea, escribe «Producto no utilizado», selecciona «Apto para venta» y confirma
Entonces se registra una devolución de 2 unidades vinculada a esa línea, con el lote y el motivo indicados
Y quedan 3 unidades pendientes de devolver y se muestra «Devolución registrada correctamente».
~~~

### Escenario 2 · Registrar una devolución total

~~~gherkin
Dado que se vendieron 3 unidades de «Correa para perro», categoría «Accesorios», lote «L-002», en una venta confirmada sin devoluciones previas
Cuando el bodeguero devuelve las 3 unidades, escribe «Devolución del cliente», selecciona «Apto para venta» y confirma
Entonces se registra una devolución de 3 unidades vinculada a esa línea, con el lote y el motivo indicados
Y quedan 0 unidades pendientes de devolver y se muestra «Devolución registrada correctamente».
~~~

### Escenario 5 · Rechazar una cantidad mayor que la pendiente

~~~gherkin
Dado que se vendieron 5 collares en una línea y ya se devolvieron 3
Cuando el bodeguero intenta devolver 3 unidades más de esa línea
Entonces se muestra «La cantidad supera las unidades pendientes de devolución»
Y el saldo pendiente sigue siendo 2.
~~~

### Escenario 6 · Exigir una venta confirmada

~~~gherkin
Dado que la venta indicada no existe, está pendiente de pago o fue rechazada
Cuando el bodeguero intenta confirmar la devolución
Entonces se muestra «Debe seleccionar una venta confirmada» y se rechaza el registro.
~~~

### Escenario 7 · Rechazar cantidades inválidas

~~~gherkin
Dado que quedan 5 collares pendientes de devolver en una venta confirmada
Cuando el bodeguero intenta devolver 0, −2 o 1,5 unidades, en intentos independientes
Entonces se muestra «La cantidad debe ser un número entero mayor que cero»
Y siguen pendientes las 5 unidades.
~~~

### Escenario 8 · Identificar los datos obligatorios pendientes

~~~gherkin
Dado que el bodeguero está en el formulario con los demás datos válidos
Cuando intenta confirmar omitiendo la venta, el producto, su lote, la cantidad, el motivo o el estado del producto
Entonces el sistema identifica cada campo pendiente y conserva los saldos originales.
~~~

Un motivo vacío o compuesto solo por espacios cuenta como pendiente. El motivo es el texto que escribe el bodeguero. «Producto no utilizado» y «Devolución del cliente» son ejemplos válidos de la historia.

### Escenario 9 · Rechazar una devolución repetida cuando se agotó el saldo

~~~gherkin
Dado que se vendieron 2 collares en una línea y ambos ya fueron devueltos
Cuando el bodeguero intenta devolver otra unidad de esa misma línea
Entonces se muestra «No existen unidades pendientes de devolución»
Y la cantidad total devuelta sigue siendo 2.
~~~

## Relación con la segunda parte

La planificación asigna a HU-18a el registro y sus validaciones. La HU-18b del Sprint 4 completa el tratamiento según estado, el rechazo de categorías distintas de Accesorios y la consulta del movimiento (escenarios 3, 4 y 10). El estado físico es obligatorio en el formulario por el escenario 8.

Al integrar ambas partes, los ejemplos originales de accesorios aptos tienen además un resultado físico: en el escenario 1 el lote pasa de 20 a 22 unidades y en el 2 pasa de 10 a 13. El movimiento «Devolución de venta» conserva producto, lote, cantidad, saldos anterior y resultante, fecha, hora, responsable y motivo. Estos saldos de existencias son distintos de las 3 y 0 unidades pendientes de devolver.

Fuentes del equipo: *Historias de Usuario Finales Grupo 3*, HU-18, y *Planificación Sprints Grupo 3, Correcciones Puntos y Roles*, división de HU-18 y ficha del Sprint 3.

[Diseño del registro y pruebas previstas](../../../openspec/changes/hu-18a-devoluciones-accesorios/design.md)
