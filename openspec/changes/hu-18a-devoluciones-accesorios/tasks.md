# HU-18a · Registro de devoluciones de accesorios

## 1. Revisión y diseño

- [x] 1.1 Contrastar la HU-18 original con la distribución de escenarios y responsables de los sprints 3 y 4.
- [x] 1.2 Documentar los siete escenarios asignados conservando sus datos y mensajes.
- [x] 1.3 Revisar la venta de HU-08a y el modelo de devoluciones para diseñar el registro por línea y lote.
- [x] 1.4 Definir los datos de prueba y el resultado observable para cada escenario asignado.

## 2. Backend y pruebas

- [x] 2.1 Escribir las pruebas de cantidad, motivo, estado obligatorio, venta confirmada y saldo pendiente.
- [x] 2.2 Implementar y probar la consulta de líneas de venta con las unidades pendientes de devolver.
- [x] 2.3 Registrar la devolución vinculada a su línea y lote, conservando el motivo y el estado físico.
- [x] 2.4 Verificar por HTTP el permiso del bodeguero, los campos obligatorios y los mensajes de rechazo.
- [x] 2.5 Ejecutar las pruebas de devoluciones parciales sucesivas y simultáneas sobre la misma línea en PostgreSQL de pruebas.

## 3. Interfaz y aceptación

- [x] 3.1 Integrar el formulario de inventario con la venta, sus líneas y el registro confirmado.
- [x] 3.2 Probar el saldo mostrado y los mensajes ante campos incompletos, saldo agotado o cantidad inválida.
- [x] 3.3 Registrar los resultados de los escenarios de HU-18a para la revisión de Esteban.
