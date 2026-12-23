## Context

HU-30 (Módulo 1 – Historial Clínico, R-24, actor Veterinario) requiere registrar la atención clínica de una cita. Estado actual:
- Citas (`vet-manage-api/prisma/schema/agendamiento.prisma`, módulo `scheduling/appointments`): modelo `Cita` con estados `PROGRAMADA/CONFIRMADA/EN_CURSO/FINALIZADA/CANCELADA/NO_ASISTIO`, `CambioEstadoCita`, endpoints de registrar/cancelar/modificar/listar; no hay transición a `EN_CURSO`/`FINALIZADA` ni detalle de contexto.
- Historia clínica HU-29 (`schema/clinical.prisma`, `modules/pets`): existe `ClinicalHistory` 1:1 por paciente; se puede consultar por `patientId`.
- Permisos/RBAC: existe `consultations:create` (Veterinario). Frontend de citas solo lista/gestiona citas.
- No existe modelo/API/UI de atención clínica.

Restricciones: NestJS modular (`repositories/dtos/services/routes`), Prisma 7 PostgreSQL, ESM `.js`, Docker Compose (servicios por nombre interno, puertos host no estándar), sin carpetas `use-cases`.

## Goals / Non-Goals

**Goals:**
- Implementar HU-30 completo para los 12 escenarios: apertura de atención, validaciones, persistencia, finalización de cita, duplicado, concurrencia, permisos.
- Transición automática `CONFIRMADA -> EN_CURSO` al abrir atención; `EN_CURSO -> FINALIZADA` al guardar atención exitosa; ambas con `CambioEstadoCita`.
- Lock transaccional: solo una solicitud concurrente registra atención para la misma cita.
- Exigir historia clínica previa (HU-29); si no existe, bloquear.
- Dejar slots/contratos UI y DTO para HU-34 (receta), HU-43/44 (insumos) y HU-45+ (archivos) sin implementar su lógica.

**Non-Goals:**
- No implementar HU-34, HU-43/44, HU-45+, HU-32 (corrección) ni HU-31 como flujo independiente fuera del guardado de HU-30.
- No cambiar reglas de agenda/cancelación/reprogramación existentes.
- No crear módulos de negocio nuevos fuera de la extensión necesaria en `scheduling/appointments` y un módulo de atención clínica.

## Decisions

### 1. Modelo de datos
- Crear `ClinicalAttention` (tabla `clinical_attentions`) en `prisma/schema/clinical.prisma` (o schema clínico dedicado) con:
  - `id` UUID, `appointmentId` UUID único (1 atención por cita), `patientId`, `clientId`, `clinicalHistoryId`, `createdByUserId`.
  - `reasonForVisit` `VarChar(200)`, `diagnosis` `VarChar(700)`, `observations` `VarChar(200)?`.
  - `createdAt`, `updatedAt`.
  - Relaciones: `Cita` (1:1), `Patient`, `Client`, `ClinicalHistory`, `User` (`createdBy`). `Cita` gana relación opcional `clinicalAttention`.
- Razón 10-200 se valida en DTO/servicio (y límite DB 200). Diagnóstico requerido, máx 700 (decisión de usuario; HU-31 menciona 10-500 en doc, se adopta 700 como límite acordado para HU-30). Observaciones opcional, máx 200 caracteres (decisión de usuario).
- Alternativa: reutilizar `Cita` campos; descartada porque mezcla dominios y no soporta unicidad/auditoría propia.

### 2. Flujo de estados de cita
- `POST /api/v1/scheduling/appointments/:id/clinical-attention/start` (o acción equivalente): solo si cita está `CONFIRMADA`; valida paciente/cliente activos e historia clínica existente; en transacción con lock de cita cambia a `EN_CURSO` y crea `CambioEstadoCita` (`CONFIRMADA -> EN_CURSO`).
- `POST /api/v1/scheduling/appointments/:id/clinical-attention`: requiere cita `EN_CURSO`; valida precondiciones y campos; crea atención; cambia cita a `FINALIZADA`; crea `CambioEstadoCita` (`EN_CURSO -> FINALIZADA`).
- `GET /api/v1/scheduling/appointments/:id/clinical-attention/context`: devuelve cita, estado, paciente/cliente (con estado), historia clínica, atención existente (id) para UI y caso “Corregir”.
- Alternativa: transición a `EN_CURSO` implícita dentro del guardado; descartada porque HU pide abrir atención y registrar en estado `EN_CURSO`.

### 3. Concurrencia y duplicado
- Usar transacción Prisma + lock de fila de cita (`SELECT ... FOR UPDATE` sobre cita) en start/save. También `appointmentId @unique` en atención como garantía.
- Si ya existe atención o cita ya finalizada: responder conflicto con código/mensaje de HU-30 y `existingAttentionId` para habilitar “Corregir” (HU-32 futura).
- Si lock/conflicto de concurrencia: responder 409 con "La atención fue modificada por otro usuario. Recargue la información".

### 4. Validaciones (mapeo a escenarios)
- Esc.1/2: guardado válido -> persiste + finaliza + mensaje éxito.
- Esc.3: diagnóstico vacío -> "El diagnóstico es obligatorio".
- Esc.5: razón vacía -> "La razón de cita es obligatoria".
- Esc.6: observaciones > 100 palabras -> "Máximo 100 palabras" (se conserva mensaje HU; se aplica límite de 200 caracteres acordado también como validación de entrada).
- Esc.7: razón <10 o >200 -> "Limite de caracteres superado en Razón de cita".
- Esc.8: cita no `EN_CURSO` al registrar -> "Solo se puede registrar atención de una cita en estado 'En Curso'".
- Esc.9: cita finalizada/atención existente -> duplicado + opción Corregir.
- Esc.10: paciente inactivo -> "No es posible registrar atención de un paciente inactivo".
- Esc.11: lock/concurrencia.
- Esc.12: `consultations:create` requerido.

### 5. Frontend
- Ruta desde agenda/citas (botón visible solo para Veterinario con permiso) hacia página de atención clínica por cita.
- Al abrir: llama endpoint start/context; si estado no `CONFIRMADA` muestra bloqueo. Tras start exitoso muestra formulario en `EN_CURSO`.
- Formulario: razón, diagnóstico, observaciones; botones/slots "Crear Receta", "Agregar Insumo", "Adjuntar archivo" que abren placeholders modales/secciones sin persistencia real.
- Manejo de errores: mensajes exactos del backend; en duplicado mostrar acción “Corregir” (navegación pendiente HU-32, deshabilitada o con aviso).

### 6. Integración futura (HU-34/43/44/45+)
- DTO de guardado incluye campos opcionales reservados (`prescription`, `suppliesUsed`, `attachments`) ignorados/validados como no implementados por ahora, o se omiten del contrato v1; la UI reserva secciones con componente placeholder.
- La atención creada expone `id` para que HU futuras asocien receta/insumos/archivos por `clinicalAttentionId`.

## Risks / Trade-offs

- [HU-31 define diagnóstico 10-500; usuario pidió 700] → Adoptar 700 en HU-30 y documentar; validar consistencia con HU-31 en implementación futura.
- [Observaciones: HU dice 100 palabras, usuario dijo 200] → Implementar validación de 200 caracteres y mantener mensaje HU "Máximo 100 palabras" si se supera límite de palabras; aclarar en QA.
- [Primera consulta sin HC] → Bloqueo explícito para forzar HU-29 antes (consistente con dominio indicado).
- [Concurrencia] → Lock DB en cita evita doble registro; unique en `appointmentId` protege ante carrera.
- [HU-32 no existe] → Solo se devuelve referencia/flag de corrección; no se implementa flujo.

## Migration Plan

- Agregar modelo Prisma y migración (`prisma migrate dev` en entorno dev; contenedor API ejecuta migraciones según flujo del proyecto).
- No backfill: atenciones nuevas.
- Rollback: revertir migración/código; no hay datos previos.

## Open Questions

- Confirmar unidad de observaciones (usuario indicó “200”; HU indica “100 palabras”): implementación debe respetar mensaje HU y límite acordado.
- Confirmar si cliente inactivo usa mensaje específico nuevo o reutiliza patrón existente (propuesta: mensaje explícito de cliente inactivo).

## Entorno / comandos

- Puertos (docker-compose): API `3080`, Front web `5174`, Postgres host `55432`, Redis `6380`, RabbitMQ `5673/15673`.
- Env: copiar `.env.example` a `.env`; API usa `DATABASE_URL` con host `postgres` en red Docker.
- Arranque: `make up` / `make down` / `make logs`.
- Pruebas/lint: `make test`, `make lint`; backend `cd vet-manage-api && npm test`, frontend `cd vet-manage-frontend && npm test`.
