## Context

HU-09 requiere baja definitiva de pacientes (`Paciente` Módulo 1, RF-07). El estado `DEACTIVATED` ya existe en `RecordStatus`, y `pets:deactivate` ya está definido y asignado a Gerente/Veterinario; Recepcionista no lo tiene y Técnico Veterinario solo tiene `pets:read`/`medical-history:read` relevantes. `Client` ya implementa el patrón de baja definitiva (HU-03): columnas de baja, servicio transaccional, auditoría, modal frontend.

Gaps: `Patient` no guarda fecha/usuario/motivo de baja; no hay endpoint/DTO/servicio/UI; `clinical-history-modal` se oculta en `/pets` para pacientes no-ACTIVE; no hay chequeo de citas futuras por paciente antes de baja. `Cita` tiene `estado`, `fechaHora`, `pacienteId` e índice `pacienteId, fechaHora`.

## Goals / Non-Goals

**Goals:**
- Implementar Esc.1-6 de HU-09 con comportamiento auditable y sin eliminación física.
- Reusar patrones existentes: `ChangeClientStatusService`/HU-03, `ApiException`/`success` envelope, `AuditService.record`, modal de confirmación.
- Bloquear baja si hay citas futuras `PROGRAMADA` o `CONFIRMADA`.

**Non-Goals:**
- Reactivar paciente de baja.
- Implementar HU-08 edición, HU-10 inactivar, HU-11 activar (salvo no romper compatibilidad).
- Cambiar reglas de cancelación/reprogramación de agenda más allá de lo necesario para HU-09.
- Incluir P3009, docs QA HU-01 u HUs no relacionadas en commit.

## Decisions

### 1. Metadatos de baja en `Patient`
- **Decisión**: agregar `deactivatedAt`, `deactivatedById`, `deactivationReason` y relación `deactivatedBy` a `User`, igual patrón que `Client`.
- **Rationale**: HU-09 Esc.1 exige registrar fecha, usuario y motivo; ficha debe mostrarlos.
- **Alternativa**: leer desde `audit_logs`; descartada por acoplamiento y permisos.

### 2. Endpoint dedicado de desactivación
- **Decisión**: `PATCH /api/v1/pets/:patientId/deactivate` con body `{ reason }`, `@RequirePermissions('pets:deactivate')`.
- **Rationale**: consistente con `PATCH /clients/:id/deactivate`; semántica clara y no confunde con update genérico.

### 3. Regla de citas futuras pendientes
- **Decisión**: bloquear cuando existe `Cita` con `pacienteId = :id`, `estado IN (PROGRAMADA, CONFIRMADA)` y `fechaHora >= localNow(now)`.
- **Rationale**: confirmado por usuario; alineado con estados del agendamiento y patrón `work-schedule.repository`. Usar `localNow()` por convención de almacenamiento agenda.
- **Riesgo**: carrera cita-nueva vs baja. Mitigación: ejecutar chequeo y update en transacción; evaluar advisory lock por paciente si el flujo de registro de citas puede ejecutarse concurrentemente (registro ya usa locks por sala/veterinario; extender a paciente es opción segura).

### 4. Visibilidad y solo lectura
- **Decisión**: pacientes `DEACTIVATED` siguen visibles en `/pets` con badge “De baja”; ficha muestra metadatos y no ofrece acciones mutantes. Historial clínico se puede abrir, pero registrar/corregir queda deshabilitado.
- **Rationale**: confirmado por usuario; cumple Esc.3 y consistencia con clientes.

### 5. Historial clínico en paciente de baja
- **Decisión**: `GET /pets/:id/clinical-history` sigue permitido para lectura con `medical-history:read`; `POST` y `POST /corrections` rechazan si paciente no es `ACTIVE` con mensaje de negocio claro.
- **Rationale**: Esc.3 requiere conservar y mostrar en solo lectura; Esc.5 impide modificación.

## Risks / Trade-offs

- **[Migración de esquema]** → Cambio aditivo, columnas nullables; requiere autorización ya otorgada. Rollback por migración inversa.
- **[Carrera con agendamiento]** → Lock transaccional/advisory por paciente; agregar prueba de concurrencia si es viable.
- **[Divergencia con HU-08/HU-11 remotas]** → Mantener cambios mínimos y compatibles (no tocar update/activate inexistentes en esta rama).
- **[Mensaje de bloqueo por citas]** → Debe ser claro y orientar a cancelar/reprogramar; no exponer datos sensibles innecesarios.

## Migration Plan

1. Generar migración `add_patient_deactivation` con columnas y FK.
2. Ejecutar `prisma migrate deploy` y `prisma generate` en entorno Docker autorizado.
3. Implementar backend/frontend/tests.
4. Rollback: migración inversa que elimine FK/columnas; solo seguro si no hay datos dependientes.

## Open Questions

- Ninguna bloqueante; decisiones 1-3 confirmadas por usuario (migración sí, regla citas futuras sí, pacientes de baja visibles).
