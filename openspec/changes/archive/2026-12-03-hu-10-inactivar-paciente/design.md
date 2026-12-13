## Context

- Backend: NestJS + Prisma (`vet-manage-api`). El dominio de mascotas vive en `src/modules/pets` (controlador `PatientsController`, servicios en `services/patients/*`, `PatientRepository`). Permisos `pets:inactivate` / `pets:activate` ya están en catálogo de roles/permisos (`config/roles.catalog.ts`, `config/permissions/clinical.permissions.ts`) para Recepcionista y Gerente.
- Estado de paciente: `RecordStatus` (`ACTIVE | INACTIVE | DEACTIVATED`) en Prisma; `Patient.status` por defecto `ACTIVE`.
- Auditoría: `AuditService`, catálogo `AUDIT_ACTIONS.inactivate` (`"Inactivar"`), módulo `AUDIT_MODULES.patients` (`"Pacientes"`). El patrón de cambio de estado reversible se usa en `ChangeClientStatusService` y en cambio de estado de especie/raza; para pacientes conviene un servicio dedicado en `modules/pets`.
- Citas futuras: modelo `Cita` en `prisma/schema/agendamiento.prisma` con `pacienteId`, `estado` (`PROGRAMADA | CONFIRMADA | ...`), `fechaHora`. HU-10 Esc. 4 exige impedir inactivar si existen citas futuras en `PROGRAMADA` o `CONFIRMADA` (interpretación: `fechaHora > now()` o equivalencia en UTC/servidor consistente con el resto de agenda; se usará comparación con fecha/hora del servidor al momento de la petición, documentando en código).
- Frontend: `PatientsPage` (`vet-manage-frontend/src/modules/pets/pages/patients-page.tsx`) lista/busca pacientes, abre detalle; no hay acciones de cambio de estado. Hay patrón de diálogo de confirmación en clientes (`ClientDeactivateModal`/modales de estado).

Constraints del proyecto (de `AGENTS.md` / contexto): ESM con imports `.js`, capas `repositories/dtos/services/routes`, Prisma como acceso a datos, no inventar módulos nuevos fuera de estructura existente.

## Goals / Non-Goals

**Goals:**
- Exponer `PATCH /api/v1/pets/:patientId/inactivate` (o ruta equivalente acordada con convención del proyecto) con guard `pets:inactivate`, transacción que actualiza estado a `INACTIVE` y registra auditoría.
- Rechazar: id no UUID (400), paciente inexistente (404), paciente ya `INACTIVE` (definir respuesta consistente; se recomienda 409 con mensaje claro o 200 idempotente; preferir 409 para alinear con “no se puede inactivar si no cumple reglas” salvo que el equipo prefiera idempotencia — **se elige 409** si ya está inactivo para ser explícito), paciente `DEACTIVATED` (409 o 400; **se elige 409** con mensaje que indique estado no permitido para esta acción, coherente con mensajes actuales), y si hay citas futuras `PROGRAMADA|CONFIRMADA` (409) con mensaje de HU-10 Esc. 4.
- Mensaje de éxito: “Paciente inactivado exitosamente”.
- UI: botón/acción «Inactivar» en listado o detalle solo con permiso y solo si `status === ACTIVE`, modal de confirmación, toast éxito/error, refresco de datos.
- Actualizar delta de spec `audit-log` para incluir la acción auditada de inactivación de paciente.

**Non-Goals:**
- Implementar HU-11 (activar paciente) ni HU-09 (dar de baja) en este cambio.
- Cambios de esquema Prisma/migraciones si no son estrictamente necesarios (no se esperan).
- Rediseñar completamente el `PatientsPage`; solo añadir acción y flujo mínimo.
- Bloquear selección de pacientes inactivos en todos los formularios de agenda de otros módulos si aún no hay puntos de integración claros en este repo; se documentará en tareas verificar/ajustar el punto existente si aplica.

## Decisions

1. **Ruta y método**: `PATCH /api/v1/pets/:patientId/inactivate` (mismo estilo que clientes: `/clients/:id/inactivate`). Alternativa `POST .../status` se descarta por claridad y consistencia.
2. **Servicio**: nuevo `ChangePatientStatusService` en `modules/pets/services/patients/` con método `inactivate(patientId, actorId)`. Alternativa: mezclar en `SearchPatientsService`/`RegisterPatientService` se descarta por tamaño y responsabilidades.
3. **Comprobación de citas futuras**: consulta en el mismo contexto transaccional o antes de la transacción con `PrismaService` (o repositorio de agenda si existe y es reutilizable). Se busca `Cita` donde `pacienteId`, `estado IN ['PROGRAMADA','CONFIRMADA']`, `fechaHora > new Date()`. Si existe al menos una, lanzar `ApiException` 409 con mensaje claro (ej. “No se puede inactivar el paciente porque tiene citas futuras pendientes. Cancele o reprograme las citas antes de continuar.”). Nota: el texto exacto debe alinearse con HU-10 Esc. 4; se propone un mensaje único del backend y el frontend lo muestra.
4. **Idempotencia**: si `status === INACTIVE` → 409 con mensaje “El paciente ya está inactivo” (o equivalente). Si `status === DEACTIVATED` → 409 con mensaje “No se puede inactivar un paciente dado de baja”. Evita ambigüedad.
5. **Auditoría**: dentro de `$transaction`, tras validar y antes/después de `update`, llamar a `audit.record` con `action: AUDIT_ACTIONS.inactivate`, `module: AUDIT_MODULES.patients`, `affectedRecord: "${patient.name} (${patient.code})"`, `previousValue/newValue` opcionalmente `{ status: "Activo"|"Inactivo" }` siguiendo el patrón de clientes (`STATUS_LABELS`).
6. **Frontend**: modal de confirmación similar a clientes (título “Inactivar paciente”, texto de consecuencia, botones Confirmar/Cancelar). Llamada API nueva en `patient.service.ts` y estado en `PatientsPage` (o hook dedicado). Permiso: `hasPermission('pets:inactivate')`.

## Risks / Trade-offs

- **[Riesgo] Texto del mensaje de citas futuras difiere del UI/UX esperado** → Mitigar: definir mensaje en constante del servicio backend y reutilizar en tests; revisar con HU-10 Esc. 4 al implementar.
- **[Trade-off] Consultar agenda desde módulo pets crea acoplamiento** → Aceptado por ahora (mismo repo, mismo Prisma). Si más adelante se mueve a servicio de dominio, refactorizar; no bloquear HU-10.
- **[Riesgo] Zona horaria en `fechaHora`** → Mitigar: usar `new Date()` del servidor (misma convención que el resto del sistema) y comparar como DateTime Prisma.
- **[Riesgo] Paciente inactivo seleccionado en flujos de agenda** → Mitigar: añadir verificación en backend de creación de cita si existe ese endpoint en este repo (fuera del alcance mínimo de HU-10 si no toca pets controller), y al menos validar en `PatientsPage` no ofrecer inactivar si hay citas pendientes no es suficiente; la regla principal es el backend de inactivación. 

## Migration Plan

- Sin migraciones de BD. Despliegue: backend y frontend juntos; el permiso `pets:inactivate` ya existe en seeds/roles (verificar en datos de prueba si es necesario).
- Rollback: revertir PR (quita endpoint y UI). No hay datos incompatibles.

## Open Questions

- ¿El mensaje exacto para “citas futuras pendientes” debe ser idéntico al de clientes (“cancele o reprograme…”)? Se propone: “El paciente tiene citas futuras programadas o confirmadas. Cancélelas o reprogramelas antes de inactivarlo.” (ajustar acentos/ortografía si el proyecto usa otra forma).
- ¿La respuesta cuando ya está `INACTIVE` debe ser 409 o 200 idempotente? Se propone 409 por claridad; confirmar si hay preferencia del equipo.