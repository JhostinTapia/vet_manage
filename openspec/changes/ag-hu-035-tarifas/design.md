# Diseño

PATCH por id recibe el estado deseado, bloquea la fila y escribe la transición y el responsable solo cuando cambia. El botón de la fila pide confirmación al inactivar.

RatesPage consume rates-api.ts y schedulingApi.listBranches. RatesController aplica los permisos del catálogo roles.catalog.ts. Administrador y Gerente gestionan, Recepcionista consulta tarifas activas. Tarifa referencia Servicio y Sucursal. HistorialTarifa referencia al usuario autenticado. AppointmentsRepository registra Cita.importeReserva a partir de la tarifa activa del par y la modificación lee el valor guardado. Se conserva el esquema Decimal(12,2).
