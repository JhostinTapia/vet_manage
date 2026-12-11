# HU-033 · Registrar la tarifa de un servicio en una sucursal

## Why

Como administrador o gerente, quiero registrar el precio de un servicio en una sucursal, para que ese servicio pueda reservarse en esa sucursal con un importe definido.

## What Changes

POST inserta Tarifa y su REGISTRO mediante escritura anidada. La clave única servicioId/sucursalId arbitra altas concurrentes y P2002 se traduce a 409. Citas consulta el precio en el servidor.

## Impact

Base de revisión: HU-032. Afecta Agenda › Tarifas, la API de Agendamiento y sus pruebas.
