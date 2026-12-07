# Diseño

PATCH por id bloquea la fila antes de comparar el Decimal y su estado. El movimiento comparte la transacción y fecha de vigencia. La UI valida el texto antes de enviar un número y sustituye la fila recibida.

RatesPage consume rates-api.ts y schedulingApi.listBranches. RatesController aplica los permisos del catálogo roles.catalog.ts. Administrador y Gerente gestionan, Recepcionista consulta tarifas activas. Tarifa referencia Servicio y Sucursal. HistorialTarifa referencia al usuario autenticado. AppointmentsRepository registra Cita.importeReserva a partir de la tarifa activa del par y la modificación lee el valor guardado. Se conserva el esquema Decimal(12,2).

El detalle de modificación de Citas calcula saldoPendiente restando los pagos aprobados a Cita.importeReserva con Decimal. La pantalla muestra el saldo en citas modificables.
