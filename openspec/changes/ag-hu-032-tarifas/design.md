# Diseño

GET conserva el tipo Rate[] de rates-api.ts. El servidor limita las filas según los permisos efectivos. La pantalla combina servicios y sucursales disponibles para presentar también los pares sin precio a gestores.

RatesPage consume rates-api.ts y schedulingApi.listBranches. RatesController aplica los permisos del catálogo roles.catalog.ts. Administrador y Gerente gestionan, Recepcionista consulta tarifas activas. Tarifa referencia Servicio y Sucursal. HistorialTarifa referencia al usuario autenticado. AppointmentsRepository registra Cita.importeReserva a partir de la tarifa activa del par y la modificación lee el valor guardado. Se conserva el esquema Decimal(12,2).
