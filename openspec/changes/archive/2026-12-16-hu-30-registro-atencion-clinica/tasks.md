## 1. Modelo y migración

- [x] 1.1 Agregar modelo `ClinicalAttention` (y relaciones en `Cita`, `Patient`, `Client`, `ClinicalHistory`, `User`) en Prisma schema clínico con campos: razón (200), diagnóstico (700), observaciones (200, opcional), autor, fecha/hora, vínculos y `appointmentId` único.
- [x] 1.2 Generar/aplicar migración Prisma y verificar cliente Prisma regenerado sin errores.

## 2. Backend - contexto y transición de cita

- [x] 2.1 Crear DTOs/contratos para contexto de atención y para iniciar atención; validar IDs y payload.
- [x] 2.2 Implementar repositorio/servicio para obtener contexto de cita (cita, estado, paciente+estado, cliente+estado, historia clínica, atención existente).
- [x] 2.3 Implementar acción “iniciar atención”: lock de cita + transacción; solo `CONFIRMADA`; valida paciente/cliente activos e historia clínica existente; cambia a `EN_CURSO`; crea `CambioEstadoCita`; retorna contexto actualizado.
- [x] 2.4 Exponer endpoints `GET /scheduling/appointments/:id/clinical-attention/context` y `POST /scheduling/appointments/:id/clinical-attention/start` protegidos con `consultations:create`.

## 3. Backend - registro de atención clínica

- [x] 3.1 Crear DTO de registro con validaciones: razón requerida 10-200, diagnóstico requerido máx 700, observaciones opcional máx 200 caracteres y regla de 100 palabras (mensaje HU).
- [x] 3.2 Implementar servicio transaccional de guardado con lock de cita: valida cita `EN_CURSO`, no duplicado, paciente/cliente activos, HC existente, permisos/reglas; crea atención; cambia cita a `FINALIZADA`; registra `CambioEstadoCita`; retorna mensaje de éxito.
- [x] 3.3 Manejar conflictos: duplicado/finalizada devuelve datos para “Corregir” (HU-32) y mensaje HU; concurrencia devuelve 409 con mensaje HU.
- [x] 3.4 Exponer `POST /scheduling/appointments/:id/clinical-attention` protegido con `consultations:create`.

## 4. Frontend - flujo de atención clínica

- [x] 4.1 Agregar tipos/servicio API para contexto, iniciar y guardar atención clínica.
- [x] 4.2 Agregar ruta/pantalla de atención clínica por cita y entrada desde listado/detalle de citas visible solo para rol con `consultations:create`.
- [x] 4.3 Al abrir pantalla ejecutar start/context: mostrar bloqueos por estado/HC/paciente/cliente y transicionar UI a `EN_CURSO` cuando aplique.
- [x] 4.4 Implementar formulario (razón, diagnóstico, observaciones) con validaciones y mensajes exactos de HU-30; manejar respuestas de éxito, duplicado (mostrar opción Corregir), concurrencia y sin permiso.

## 5. Slots de integración futura

- [x] 5.1 Agregar secciones/placeholders UI “Crear Receta”, “Agregar Insumo”, “Adjuntar archivo” (HU-34, HU-43/44, HU-45+) sin lógica de negocio ni persistencia real.
- [x] 5.2 Definir contrato/respuesta de atención con IDs necesarios para que futuras HU enlacen receta/insumos/archivos.

## 6. Pruebas y verificación

- [x] 6.1 Pruebas unitarias backend para reglas: estado permitido, validaciones, no duplicado, paciente/cliente/HC, concurrencia/lock, transición de estados y `CambioEstadoCita`.
- [x] 6.2 Pruebas frontend para formulario, mensajes y manejo de estados de error/éxito.
- [x] 6.3 Verificación manual: flujo HU-30 (abrir confirmada -> en curso -> guardar -> finalizada) y casos de bloqueo; ejecutar tests/lint relevantes. (API/DB Docker + tests automáticos OK + confirmación manual UI por usuario)
