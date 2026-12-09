# HU-032 · Consultar el catálogo de Tarifas

## Why

Como administrador, gerente o recepcionista, quiero consultar las tarifas de cada servicio por sucursal, para conocer el precio vigente de una reserva antes de registrarla o modificarla.

## What Changes

GET conserva el tipo Rate[] de rates-api.ts. El servidor limita las filas según los permisos efectivos. La pantalla combina servicios y sucursales disponibles para presentar también los pares sin precio a gestores.

## Impact

Base de revisión: HU-025. Afecta Agenda › Tarifas, la API de Agendamiento y sus pruebas.
