# Diseño

GET por id devuelve movimientos descendentes por fecha e id y el final de cada periodo. La pantalla usa America/Guayaquil y admite responsables nulos en filas anteriores.

RatesPage consume rates-api.ts y schedulingApi.listBranches. RatesController aplica los permisos del catálogo roles.catalog.ts. Administrador y Gerente gestionan, Recepcionista consulta tarifas activas. Tarifa referencia Servicio y Sucursal. HistorialTarifa referencia al usuario autenticado. AppointmentsRepository registra Cita.importeReserva a partir de la tarifa activa del par y la modificación lee el valor guardado. Se conserva el esquema Decimal(12,2).
