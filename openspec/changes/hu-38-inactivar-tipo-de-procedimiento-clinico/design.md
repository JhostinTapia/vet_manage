## Context

- HU-37 ya creó el catálogo de Tipos de Procedimiento (`ProcedureType`) con `isActive: Boolean @default(true)` y las rutas `GET /procedure-types` y `GET /procedure-types/active`.
- HU-39 registra procedimientos clínicos asociados a un `ProcedureType`; su formulario consume `GET /procedure-types/active`, y el repositorio devuelve solo tipos activos.
- `ChangeProcedureStatusService` ya resuelve el mismo patrón para Procedimientos Clínicos (HU-40): transacción, rechazo de estados repetidos y auditoría.
- El permiso `procedure-types:inactivate` ya existe en `clinical.permissions.ts`; había sido previsto por el catálogo de permisos pero aún no se usaba en ninguna ruta.
- La página `/catalogs` ya separa «Tipos de procedimiento clínico» y «Procedimientos clínicos»; la primera usa `procedure-types-page.tsx`.

## Goals / Non-Goals

**Goals:**
- Permitir inactivar y reactivar un Tipo de Procedimiento sin borrar datos ni historial.
- Ocultar los tipos inactivos en los formularios de nuevos procedimientos (sin cambios, ya ocurre por `listActive`).
- Registrar la transición en la auditoría dentro de la misma transacción.
- Exponer la acción en la UI de `/catalogs` con confirmación y permisos.

**Non-Goals:**
- Eliminar tipos, editar nombre/descripción o cambiar el formulario de procedimientos.
- Modificar procedimientos existentes o historiales clínicos.

## Decisions

1. **Un servicio de cambio de estado**
   - `services/change-procedure-type-status.service.ts` con `execute(id, isActive, actorId)`.
   - Reutiliza el patrón de `ChangeProcedureStatusService` (procedimientos) para mantener consistencia.

2. **Reglas de estado**
   - 404 «Tipo de procedimiento no encontrado» si no existe.
   - Estado repetido → `409` con «El tipo de procedimiento ya está inactivo/activo», sin escribir ni auditar.
   - Transición válida → actualización de `isActive` + auditoría en `$transaction`.

3. **Rutas**
   - `PATCH /procedure-types/:id/status` recibe `{ isActive: boolean }` para clientes que prefieran un único endpoint.
   - `PATCH /procedure-types/:id/inactivate` y `/activate` son atajos sin cuerpo, alineados con las rutas de procedimientos.
   - Las tres exigen `procedure-types:inactivate` y `ParseUUIDPipe`.

4. **Auditoría**
   - `action`: «Inactivar»/«Activar»; `module`: «Tipos de procedimiento»; `affectedRecord`: nombre del tipo; `previousValue`/`newValue`: `{ status: 'Activo'|'Inactivo' }`.
   - Se escribe en la misma transacción; si falla, el estado no cambia.

5. **Frontend**
   - Columna «Acciones» solo con `procedure-types:inactivate`.
   - Botón «Inactivar» para un tipo activo y «Activar» para uno inactivo; ambos abren confirmación.
   - Al confirmar se actualiza la fila y se muestra el mensaje de éxito; al cancelar no se llama a la API.
   - El botón se deshabilita mientras la petición está en curso.

6. **Conservación del historial**
   - No se toca `Procedure` ni sus relaciones. `ProcedureType` inactivo sigue resolviendo en consultas históricas porque solo se filtra por `isActive` en `findActive()`.

## Risks / Trade-offs

- [Concurrencia] Dos inactivaciones simultáneas: la segunda encuentra el estado ya aplicado y responde `409` sin escribir. Aceptable para el catálogo.
- [Rutas duplicadas] `/status`, `/inactivate` y `/activate` comparten servicio; no hay lógica divergente.
- [Permisos] La matriz de roles y el enunciado de la HU difieren; se sigue el patrón de HU-37 (Administrador y Técnico Veterinario) y se conserva el permiso que Gerente/Veterinario ya tenían por `procedureCatalog`.
