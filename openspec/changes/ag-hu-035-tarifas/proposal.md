# HU-035 · Inactivar o reactivar una tarifa

## Why

Como administrador o gerente, quiero inactivar o reactivar la tarifa de un servicio en una sucursal, para dejar de ofrecer o volver a ofrecer ese servicio allí sin perder sus precios ni afectar las citas registradas.

## What Changes

PATCH por id recibe el estado deseado, bloquea la fila y escribe la transición y el responsable solo cuando cambia. El botón de la fila pide confirmación al inactivar.

## Impact

Base de revisión: HU-033. Afecta Agenda › Tarifas, la API de Agendamiento y sus pruebas.
