## 1. Servicio y rutas (API)

- [x] 1.1 Agregar `findById(id, tx)` y `updateStatus(id, isActive, tx)` a `ProcedureTypesRepository`.
- [x] 1.2 Crear `ChangeProcedureTypeStatusDto` con `isActive: boolean`.
- [x] 1.3 Crear `ChangeProcedureTypeStatusService.execute(id, isActive, actorId)`: 404, 409 para estado repetido, actualización + auditoría («Inactivar»/«Activar» / «Tipos de procedimiento») en la misma transacción.
- [x] 1.4 Agregar `PATCH /procedure-types/:id/status`, `/inactivate` y `/activate` en `ProcedureTypesController` con `procedure-types:inactivate`, `ParseUUIDPipe` y el usuario autenticado; registrar el servicio en `ProcedureTypesModule`.
- [x] 1.5 Pruebas del servicio y del controlador: inactivar, activar, estado repetido, 404, sin sesión, permiso y contenido exacto de la auditoría.
- [x] 1.6 Actualizar el catálogo de roles (`procedure-types:inactivate` para Administrador y Técnico Veterinario) y su prueba.

## 2. Frontend

- [x] 2.1 Agregar `inactivate(id)`, `activate(id)` y `changeStatus(id, isActive)` en `procedure-types.service.ts`.
- [x] 2.2 Columna «Acciones» en la lista de Tipos de Procedimiento con botón «Inactivar»/«Activar», visible solo con `procedure-types:inactivate`.
- [x] 2.3 Confirmación previa, actualización de la fila, toast de éxito/error y botón deshabilitado mientras se guarda; cancelar no llama a la API.
- [x] 2.4 Pruebas: inactivar confirmado, cancelar, activar, ocultar acciones sin permiso y registrar tipo sin regresiones.

## 3. Verificación

- [x] 3.1 Ejecutar pruebas, lint, `tsc` y build de API y frontend.
  - API 1227 pruebas; frontend 664 pruebas; lint con 0 errores; build de ambos OK.
- [x] 3.2 Validar los artefactos OpenSpec del cambio (`openspec validate ... --strict`).
- [ ] 3.3 Prueba manual/e2e en `/catalogs`: inactivar un tipo, comprobar que desaparece del formulario de nuevos procedimientos y que un procedimiento histórico conserva su tipo.
