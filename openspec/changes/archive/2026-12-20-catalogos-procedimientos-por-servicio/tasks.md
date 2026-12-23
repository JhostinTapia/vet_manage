## 1. Coordinación y documentación

- [x] 1.1 Avisar al grupo y al Módulo 2 y 3 antes de editar `agendamiento.prisma`, `list-branches.service.ts`, `branch.repository.ts`, `appointments.repository.ts`, `clinical-uses.service.ts`, `app-shell.tsx` y `router.tsx`.
- [x] 1.2 Diagrama de clases (`docs/modulo-1-historial-clinico/diagramas/clases.md`): agregar `Servicio` y la relación Procedimiento `0..*` → `0..1` Servicio.
- [x] 1.3 HU-39: campo opcional «Se agenda como». HU-40: indicar que el bloqueo por citas se aplica cuando `ProcedimientoClinico` se programe en una `Cita` (HU-41).

## 2. Base de datos

- [x] 2.1 En `clinical-procedures.prisma`, agregar `Procedure.servicioId` (opcional, `onDelete: SetNull`, con índice). En `agendamiento.prisma`, quitar `Servicio.procedureId` y agregar `procedimientos Procedure[]`.
- [x] 2.2 Crear la migración y reiniciar la base de desarrollo; los datos de prueba no se migran.
- [x] 2.3 Ajustar el seed: tipos y procedimientos ligados a los servicios del seed de agenda («Consulta general», «Cirugía menor», «Vacunación»…), y alguno sin servicio.

## 3. Backend del catálogo

- [x] 3.1 Eliminar `procedure-agenda-publisher.service.ts` con su spec y `procedure-agenda.module.ts`, y quitar sus llamadas en `register-procedure.service.ts`, `change-procedure-status.service.ts` y `list-branches.service.ts`.
- [x] 3.2 `RegisterProcedureDto`: `servicioId` opcional (UUID). `RegisterProcedureService`: validar existencia (404) y estado activo (409).
- [x] 3.3 `ProceduresRepository.findAll`: incluir `servicio` y aceptar el filtro `servicioId`. Agregar `GET /procedures/agenda-services` con `procedures:read`.
- [x] 3.4 `ChangeProcedureStatusService`: quitar la búsqueda de servicios enlazados y de citas futuras; mantener el chequeo del tipo activo y la auditoría.
- [x] 3.5 Pruebas: registro con y sin servicio, servicio inexistente e inactivo, listado y filtro, endpoint de servicios con y sin permiso, y cambio de estado.

## 4. Ajustes mínimos en otros módulos

- [x] 4.1 `branch.repository.ts` y `appointments.repository.ts`: quitar las lecturas de `servicio.procedure` (filtro del selector y bloqueo por procedimiento inactivo) y actualizar sus pruebas.
- [x] 4.2 `clinical-uses.service.ts`: reemplazar `servicio.procedureId` por `servicio.procedimientos`, y la descripción del acto por el servicio; actualizar sus pruebas.
- [x] 4.3 Comprobar con `git diff --stat` que no cambió la página de citas ni otro archivo de `modules/scheduling/` del frontend.

## 5. Frontend

- [x] 5.1 Rutas `/catalogs/species` y `/catalogs/procedures` con su entrada y permiso en el menú; `/catalogs` redirige a la primera permitida. Eliminar `CatalogsPage` y `catalog-tabs.ts`.
- [x] 5.2 `procedures.service.ts`: tipo `servicio` en el procedimiento, `servicioId` en el registro y `listAgendaServices`.
- [x] 5.3 `ProceduresPage`: tabla con «Se agenda como», búsqueda, filtros por tipo y estado, estado vacío y pie, con el estilo de `common/ui/`.
- [x] 5.4 Panel de detalle con el servicio, la duración, los datos y los insumos, y confirmación de «Inactivar» o «Activar».
- [x] 5.5 `ProcedureTypesPanel` con alta (nombre y descripción), «Inactivar» o «Activar» y conteo por tipo; retirar la tabla de tipos.
- [x] 5.6 `ProcedureFormDialog` por secciones, con el desplegable de tipo (búsqueda y «Crear tipo») y el de «Se agenda como», el precio con prefijo «$», las tarjetas de hospitalización, los insumos y el resumen del pie.
- [x] 5.7 Pruebas: tabla y filtros, detalle con y sin servicio, validaciones, elegir servicio, crear un tipo desde el desplegable, insumos y guardado.

## 6. Frontend de especies y razas

- [x] 6.1 `SpeciesBreedsPage` con la tarjeta de pestañas «Especies» y «Razas» (con conteo), búsqueda, filtro por especie en Razas, filtro de estado con conteos, estado vacío con «Limpiar filtros» y pie con paginación.
- [x] 6.2 Tabla de especies (avatar, «N razas», descripción, actualización, estado, «Ver») y tabla de razas (iniciales, especie, descripción, actualización, estado, «Ver»), con el estilo de `common/ui/`.
- [x] 6.3 Panel de especie con datos, razas y «+ Nueva raza de {especie}»; panel de raza con sus datos. En el pie, «Editar datos» e «Inactivar»/«Activar» según el permiso, con el diálogo de confirmación actual.
- [x] 6.4 Diálogos de alta y edición de especie y de raza, con las validaciones y los mensajes actuales («Especie registrada exitosamente», «Raza actualizada exitosamente»…).
- [x] 6.5 Pasar las pruebas de `species-page.test.tsx` y `breeds-page.test.tsx` a la página nueva (alta, edición, cambio de estado, errores del backend, permisos y filtros) y eliminar las páginas, el CSS y las pruebas antiguas.

## 7. Verificación

- [x] 7.1 Correr `npm test` del API y del frontend, `make lint` y `make build`.
- [x] 7.2 Con la base limpia en Docker: registrar un procedimiento con y sin servicio y comprobar que la agenda no recibe servicios ni tarifas nuevas.
- [x] 7.3 Revisión visual contra el prototipo a 1440 px, 1080 px y 400 px.
- [x] 7.4 PR del fork a `esteban-ll-aguilar/vet_manage:development` con la lista de archivos de otros módulos y el aviso al grupo.
