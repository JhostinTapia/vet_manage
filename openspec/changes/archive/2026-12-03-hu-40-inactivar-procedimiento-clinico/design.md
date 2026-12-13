## Context

El catálogo de procedimientos clínicos (`Procedure`) ya existe con `isActive`, CRUD parcial (crear/listar) y permisos RBAC. HU-40 agrega el cambio de estado. No existe aún un vínculo directo entre `Procedure` y citas/programaciones clínicas futuras en el esquema actual; la agenda usa `Servicio/Cita`.

## Goals / Non-Goals

**Goals:**
- Permitir activar/inactivar procedimientos con permiso `procedures:deactivate`.
- Auditar cambios con acción, módulo, registro afectado, estado anterior/nuevo.
- Exponer estado y acción en UI del catálogo.
- Mantener idempotencia y 404 en procedimiento inexistente.

**Non-Goals:**
- Crear modelo de citas/procedimientos clínicos futuros inexistente.
- Implementar facturación/caja no presente.

## Decisions

- **API**: `PATCH /api/v1/procedures/:id/status` con `{ isActive }`, más alias `/deactivate` y `/activate`, protegidos por `procedures:deactivate`.
- **Servicio**: `ChangeProcedureStatusService` con transacción Prisma; si el estado ya es el solicitado, no escribe ni audita.
- **Auditoría**: `AUDIT_ACTIONS.inactivate/activate`, `AUDIT_MODULES.procedures`, affected record `Nombre (Tipo)`.
- **RBAC**: agregar `procedures:deactivate` a `administrator` y `veterinary_technician`; manager/veterinarian ya lo tenían por `procedureCatalog`.
- **Pendientes futuros**: se documenta como restricción dependiente de módulo agenda/procedimientos programados; cuando exista la relación, la validación debe ejecutarse en la misma transacción antes de inactivar.

## Risks / Trade-offs

- [Riesgo] No hay relación Procedure-Cita futura en el esquema actual → no se puede validar Escenario 4 de forma real. Mitigación: dejar documentado, retornar comportamiento actual y agregar validación cuando exista el modelo.
- [Riesgo] Permisos cacheados en sesión → usuario no ve botón tras sync. Mitigación: reiniciar API y re-login.
