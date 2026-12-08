# HU-034 · Consultar el historial de precios de una tarifa

## Why

Como administrador o gerente, quiero consultar los precios que tuvo la tarifa de un servicio en una sucursal, para explicar el importe de cada cita y saber quién cambió cada precio.

## What Changes

GET por id devuelve movimientos descendentes por fecha e id y el final de cada periodo. La pantalla usa America/Guayaquil y admite responsables nulos en filas anteriores.

## Impact

Base de revisión: HU-035. Afecta Agenda › Tarifas, la API de Agendamiento y sus pruebas.
