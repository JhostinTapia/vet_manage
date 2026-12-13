## 1. Backend

- [x] 1.1 Agregar `ChangeProcedureStatusDto` y `ChangeProcedureStatusService` para procedimientos.
- [x] 1.2 Agregar `updateStatus` en `ProceduresRepository` y endpoints PATCH status/deactivate/activate en `ProceduresController`.
- [x] 1.3 Registrar servicio en `ProceduresModule` y asignar `procedures:deactivate` a administrator y veterinary_technician.
- [x] 1.4 Agregar pruebas unitarias de servicio/controlador para HU-40.

## 2. Frontend

- [x] 2.1 Agregar métodos de cambio de estado en `procedures.service.ts`.
- [x] 2.2 Mostrar estado y acciones Inactivar/Activar en `ProceduresPage` según permiso.
- [x] 2.3 Actualizar pruebas de `procedures-page.test.tsx`.

## 3. Verification

- [x] 3.1 Ejecutar pruebas backend de procedimientos.
- [x] 3.2 Ejecutar pruebas frontend de procedimientos.
