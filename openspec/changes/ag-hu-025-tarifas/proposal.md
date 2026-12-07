# HU-025 · Actualizar el importe de una tarifa

## Why

Como administrador o gerente, quiero cambiar el importe de la tarifa de un servicio en una sucursal, para cobrar el nuevo valor en las citas que se registren desde ese momento sin alterar las ya registradas.

## What Changes

PATCH por id bloquea la fila antes de comparar el Decimal y su estado. El movimiento comparte la transacción y fecha de vigencia. La UI valida el texto antes de enviar un número y sustituye la fila recibida.

## Impact

Base de revisión: origin/development. Afecta Agenda › Tarifas, la API de Agendamiento y sus pruebas.
