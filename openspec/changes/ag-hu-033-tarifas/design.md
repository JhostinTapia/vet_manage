# Diseño

POST inserta Tarifa y su REGISTRO mediante escritura anidada. La clave única servicioId/sucursalId arbitra altas concurrentes y P2002 se traduce a 409. Citas consulta el precio en el servidor.

RatesPage consume rates-api.ts y schedulingApi.listBranches. RatesController aplica los permisos del catálogo roles.catalog.ts. Administrador y Gerente gestionan, Recepcionista consulta tarifas activas. Tarifa referencia Servicio y Sucursal. HistorialTarifa referencia al usuario autenticado. AppointmentsRepository registra Cita.importeReserva a partir de la tarifa activa del par y la modificación lee el valor guardado. Se conserva el esquema Decimal(12,2).
