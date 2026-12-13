## Context

- **HU objetivo**: HU-29/RF-23 permite al Veterinario registrar antecedentes y estado actual en la primera consulta de una mascota activa, con número de historia clínica autogenerado y registro de fecha/hora/usuario.
- **Referencias, no implementación**: HU-30 define atención clínica durante cita en curso (coexistencia futura). HU-33 define visualización completa del historial clínico. Ambas se usan como referencia de forma/contenido y compatibilidad.
- **Estado actual**: `/pets` tiene listado paginado (`GET /api/v1/pets`, `pets:read`) y ficha de solo lectura en modal. No existe modelo Prisma, API ni UI de historia clínica. El schema `pets.prisma` define `Patient` sin relación clínica.
- **Restricciones del usuario/proyecto**: no crear PRs; no ejecutar migraciones/tocar schema sin autorización explícita; no modificar RBAC/catálogo de roles/funcionalidad de pacientes fuera del alcance requerido; mantener docs QA HU-01 sin trackear; no incluir archivos `.claude/`, `.opencode/`, `HUs/*`, `docs/.../52-consultar-usuarios.md` en commits.
- **Riesgo operativo conocido**: en repo original `development` hay un fix de migración P3009 sin commitear; no mezclarlo con HU-29.

## Goals / Non-Goals

**Goals:**
- Entregar el flujo UI solicitado: columna `Acciones` en lista de pacientes, botón `Historial Clínico`, componente con diseño base igual a ficha de mascota, disponible para pacientes `Activo`.
- Permitir crear historia clínica HU-29 solo cuando aplica (primera consulta, paciente activo, campos válidos), con feedback claro.
- Dejar el componente de historial clínico preparado para HU-30/HU-33 sin implementar sus casos de uso.
- Definir contrato API/datos verificable y pruebas antes de migración real.

**Non-Goals:**
- Implementar HU-30 (atención clínica, citas, insumos, recetas, archivos, correcciones).
- Implementar HU-33 completo (timeline, atenciones, procedimientos, vacunación, correcciones).
- Cambiar catálogo RBAC, registro de usuarios, o comportamiento de consulta/registro de pacientes fuera del acceso a historial.
- Ejecutar migraciones o modificar schema Prisma sin autorización.

## Decisions

### 1. Punto de entrada UI en `/pets`
- **Decisión**: agregar columna `Acciones` a la tabla existente. Para filas con `status === 'ACTIVE'`, mostrar botón `Historial Clínico`; para otros estados, no mostrar acción (o mostrar deshabilitada con mensaje, según UX final). El botón abre un drawer/modal de historial clínico con la misma estructura visual base que la ficha actual (`modal-overlay`, `modal-card`, grid de datos de paciente).
- **Rationale**: cumple el flujo pedido sin crear rutas nuevas ni alterar la búsqueda/paginación existente. Reutiliza el patrón visual de `patient-detail`.
- **Alternativa**: ruta dedicada `/pets/:id/clinical-history`. Descartada por no ser el flujo solicitado.

### 2. Componente Historial Clínico como contenedor extensible
- **Decisión**: crear un componente de historial clínico que reciba el paciente seleccionado y renderice: cabecera/datos del paciente (igual ficha), sección de historia clínica (HU-29), y un área/acción reservada para futuras atenciones clínicas (HU-30) visible como no disponible/informativa solo si aporta claridad; no implementar formulario HU-30.
- **Rationale**: satisface HU-33 como referencia estructural mínima y la coexistencia futura con HU-30.
- **Alternativa**: modal solo con formulario HU-29. Descartada porque no deja contenedor de historial ni coexistencia clara.

### 3. Modelo de datos propuesto (pendiente autorización)
- **Decisión**: proponer `ClinicalHistory` 1:1 con `Patient` (`patientId @unique`), campos `historyNumber` único autogenerado, `antecedents` (`VarChar/Text`, 10-150), `currentStatus` (10-150), `createdByUserId`, `createdAt`, `updatedAt`; opcional `consultedAt` no necesario porque `createdAt` cubre fecha/hora. Numeración por secuencia/contador transaccional similar a `patient_code_seq`.
- **Rationale**: HU-29 es primera consulta y una historia clínica inicial por paciente; 1:1 evita duplicados. Campos separados hacen validación y futura visualización HU-33 más simple.
- **Alternativa**: una sola columna `notes`. Descartada por perder semántica antecedentes/estado actual.

### 4. API y permisos
- **Decisión**: exponer endpoints bajo contexto de paciente, p.ej. `GET /api/v1/pets/:patientId/clinical-history` y `POST /api/v1/pets/:patientId/clinical-history` (nombres finales en implementación). Lectura requiere permiso de consulta clínica apropiado; creación requiere permiso de HU-29 (Veterinario). Reutilizar guards JWT/permisos y envelope estándar.
- **Rationale**: ancla la historia al paciente y facilita UI. La matriz indica HU-29 solo Veterinario; HU-33 Veterinario/Técnico. Hay que confirmar mapeo a permisos existentes antes de tocar RBAC.
- **Alternativa**: `/clinical-histories` independiente. Descartada por acoplamiento natural al paciente.

### 5. Reglas de negocio HU-29
- **Decisión**: validar en backend: paciente existe y está `ACTIVE`; no existe historia clínica previa; `antecedents` y `currentStatus` texto 10-150 tras trim; usuario autenticado con permiso. Guardar usuario/fecha/hora. Responder 409/400/403/404 según caso con mensajes claros.
- **Rationale**: el backend es la fuente de verdad; frontend solo mejora UX.
- **Alternativa**: solo validación frontend. Descartada.

### 6. Estrategia de entrega segura
- **Decisión**: generar artefactos OpenSpec primero; antes de implementar schema/migración, pedir autorización explícita. Mantener HU-30/HU-33 como referencias en diseño/specs y pruebas de no regresión.
- **Rationale**: cumple restricciones del usuario y evita tocar DB sin permiso.

## Risks / Trade-offs

- **[Permiso clínico no existe en catálogo] →** Inspeccionar permisos actuales (`pets:read/create`, etc.) y proponer el mínimo cambio necesario; no modificar RBAC sin autorización. Temporalmente se puede gatear por rol/permiso existente solo si se documenta y autoriza.
- **[Migración requerida] →** Preparar SQL/Prisma en propuesta pero no ejecutar `prisma migrate` ni reset sin autorización.
- **[Diseño ficha vs. historial crece] →** Mantener componente historial con layout base igual a ficha y secciones internas; evitar rediseño global de `/pets`.
- **[Coexistencia HU-30 futura] →** No acoplar el modelo/UI a “solo antecedentes”; dejar contenedor/extensión para atenciones clínicas.
- **[Cambio P3009 sin commitear en development] →** No incluirlo en HU-29; avisar antes de cualquier rebuild limpio.

## Migration Plan

1. Obtener autorización para cambio de schema/migración.
2. Agregar modelo/secuencia Prisma y generar migración en rama HU-29.
3. Ejecutar migración en entorno local autorizado; regenerar Prisma client.
4. Implementar backend, luego frontend, luego pruebas.
5. Rollback: revertir migración/código de la rama; no usar reset destructivo salvo autorización.

## Open Questions

- ¿Qué permiso exacto debe proteger crear/consultar historia clínica? La matriz dice HU-29 Veterinario, HU-33 Veterinario/Técnico; falta mapeo a permisos del sistema.
- ¿El “número de historia clínica” es global por clínica o por paciente con formato específico? HU-29 pide autogenerado; definir formato antes de migración.
- ¿El componente historial clínico debe abrirse como modal (como ficha actual) o panel lateral/ruta? El usuario pidió “componente con el mismo diseño que la ficha de mascota seleccionada”.
- ¿Se autoriza modificar `prisma/schema` y crear/ejecutar migración para HU-29?
