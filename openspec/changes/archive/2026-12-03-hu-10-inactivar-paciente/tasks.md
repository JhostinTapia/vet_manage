## 1. Backend - Dominio y API de inactivación de paciente

- [x] 1.1 Crear servicio `ChangePatientStatusService` (o equivalente) en `vet-manage-api/src/modules/pets/services/patients/` con `inactivate(patientId, actorId)`: valida UUID/existencia, rechaza `INACTIVE` y `DEACTIVATED` con 409, bloquea si hay citas futuras `PROGRAMADA/CONFIRMADA`, actualiza a `INACTIVE` y registra auditoría `Inactivar`/`Pacientes` en la misma transacción.
- [x] 1.2 Agregar soporte en `PatientRepository` (y/o repositorio/consulta Prisma necesaria) para obtener paciente por id con campos requeridos y para detectar citas futuras pendientes del paciente (`Cita`, estados `PROGRAMADA`/`CONFIRMADA`, `fechaHora > now`).
- [x] 1.3 Exponer `PATCH /api/v1/pets/:patientId/inactivate` en `PatientsController` con `JwtAuthGuard`, `PermissionsGuard` y `@RequirePermissions('pets:inactivate')`, retornando envelope de éxito con mensaje `"Paciente inactivado exitosamente"`.
- [x] 1.4 Registrar el nuevo servicio/provider en `PetsModule` y ajustar exports/imports necesarios; mantener estilo ESM con extensiones `.js`.

## 2. Backend - Pruebas

- [x] 2.1 Agregar pruebas unitarias del servicio de inactivación: éxito ACTIVE→INACTIVE, paciente no encontrado, ya inactivo, dado de baja, citas futuras pendientes, y verificación de auditoría/transacción.
- [x] 2.2 Agregar/ajustar pruebas de controlador o e2e de `pets` para el endpoint `PATCH /pets/:id/inactivate`: 200 éxito, 400 UUID inválido, 401 sin sesión, 403 sin permiso, 404 no encontrado, 409 conflictos/reglas de negocio.

## 3. Frontend - UI de inactivación de paciente

- [x] 3.1 Agregar método API en `vet-manage-frontend/src/modules/pets/services/patient.service.ts` para `PATCH /pets/:id/inactivate`.
- [x] 3.2 Actualizar `PatientsPage` para mostrar acción «Inactivar» solo a usuarios con `pets:inactivate` y filas con estado `ACTIVE`; agregar diálogo/modal de confirmación con transición Activo→Inactivo y consecuencia.
- [x] 3.3 Manejar respuesta exitosa: toast `"Paciente inactivado exitosamente"`, actualizar estado en lista/detalle sin recarga manual completa; manejar errores mostrando mensaje backend y manteniendo estado previo.

## 4. Frontend - Pruebas

- [x] 4.1 Agregar/ajustar tests de `patient.service` y de `PatientsPage` (o componentes relacionados) cubriendo visibilidad por permiso/estado, confirmación/cancelación, éxito y error de API.

## 5. Verificación y especificaciones

- [x] 5.1 Ejecutar pruebas relevantes de backend/frontend para pets/clientes afectados y corregir regresiones.
- [x] 5.2 Verificar que la implementación cumple los deltas OpenSpec (`patient-inactivation`, `patient-inactivation-ui`, `audit-log`) y que el comportamiento de HU-10 Esc. 4 (citas futuras PROGRAMADA/CONFIRMADA) está cubierto.