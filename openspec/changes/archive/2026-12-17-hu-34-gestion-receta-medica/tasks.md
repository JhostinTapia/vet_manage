## 1. Modelo y migración

- [x] 1.1 Agregar `prisma/schema/prescriptions.prisma` con `Prescription`, `PrescriptionItem`, `MedicationDoseUnit` y `AdministrationRoute`, y las relaciones inversas en `Cita`, `Patient` y `User`.
- [x] 1.2 Crear la migración `20261217120000_add_prescriptions` (con `CHECK` de dosis mayor a cero), aplicarla y regenerar el cliente Prisma.

## 2. Backend

- [x] 2.1 Reglas y mensajes de la receta (`prescription-rules.ts`) con pruebas unitarias.
- [x] 2.2 Repositorio con bloqueo de la cita, consulta y guardado que reemplaza el listado de medicamentos.
- [x] 2.3 Servicios `GetAppointmentPrescriptionService` y `SaveAppointmentPrescriptionService` (estado editable, solo lectura, 404) con pruebas unitarias.
- [x] 2.4 Controlador `GET`/`PUT /scheduling/appointments/:id/prescription` con `prescriptions:read` y `prescriptions:manage`; módulo registrado en `app.module.ts`.
- [x] 2.5 Pruebas e2e HTTP (permisos, validaciones, solo lectura, 404).

## 3. Frontend

- [x] 3.1 Tipos, reglas y servicio API del dominio `prescriptions` con pruebas.
- [x] 3.2 `PrescriptionModal`: agregar, editar, retirar con confirmación, indicaciones/observaciones, guardar, solo lectura y aviso de cambios sin guardar.
- [x] 3.3 Abrir el modal desde «Crear Receta» / «Ver Receta» en la pantalla de atención clínica.

## 4. Verificación

- [x] 4.1 Suites unitarias de API y frontend, lint y chequeo de tipos.
- [x] 4.2 Prueba contra PostgreSQL real dentro de una transacción revertida (guardar, reemplazar, leer, `CHECK` de dosis).
- [ ] 4.3 Prueba manual del flujo en la UI: abrir atención, crear receta, guardar, guardar atención y ver la receta en solo lectura.
