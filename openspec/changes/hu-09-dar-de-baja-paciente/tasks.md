## 1. OpenSpec y preparación

- [x] 1.1 Confirmar que la rama activa es `feature/modulo1/HU-09-dar-de-baja-paciente` y no incluye P3009/docs QA/HUs ajenas.
- [x] 1.2 Mantener artefactos OpenSpec del change `hu-09-dar-de-baja-paciente` completos y validados.

## 2. Datos y backend (migración autorizada)

- [x] 2.1 Agregar metadatos de baja en `Patient` y relación inversa en `User` (`deactivatedAt`, `deactivatedById`, `deactivationReason`).
- [x] 2.2 Crear y aplicar migración Prisma `add_patient_deactivation`; regenerar Prisma client.
- [x] 2.3 Implementar DTO/servicio/repositorio para `PATCH /pets/:patientId/deactivate`: motivo 1-500, ACTIVE|INACTIVE -> DEACTIVATED, 404/409/400 apropiados.
- [x] 2.4 Bloquear baja cuando existan citas futuras `PROGRAMADA`/`CONFIRMADA` con `fechaHora >= localNow(now)`; mensaje orienta a cancelar/reprogramar.
- [x] 2.5 Registrar auditoría transaccional “Dar de baja” / “Pacientes” con valor anterior y nuevo + motivo.
- [x] 2.6 Exponer endpoint con `@RequirePermissions('pets:deactivate')` y envelope estándar; incluir metadatos de baja en respuestas de paciente donde la ficha lo requiera.
- [x] 2.7 Bloquear registro/corrección de historia clínica para pacientes `DEACTIVATED`; mantener lectura solo lectura.
- [x] 2.8 Agregar pruebas backend (service/controller/repo o integración) para Esc.1-6, permisos 401/403, límites de motivo y citas futuras.

## 3. Frontend

- [x] 3.1 Extender tipos/API de pacientes para desactivar y recibir metadatos de baja.
- [x] 3.2 Agregar acción “Dar de baja” en ficha de paciente solo para `pets:deactivate` y estados ACTIVE/INACTIVE; modal con advertencia, motivo obligatorio, contador 500, cancelar sin cambios.
- [x] 3.3 Mostrar paciente `DEACTIVATED` en solo lectura: badge, fecha, responsable, motivo; sin acciones mutantes.
- [x] 3.4 Permitir abrir historial clínico de paciente `DEACTIVATED` en solo lectura; ocultar/deshabilitar registrar/corregir.
- [x] 3.5 Asegurar que selectores/agendamiento no ofrezcan pacientes `DEACTIVATED` para nuevas citas (regresión).
- [x] 3.6 Agregar pruebas frontend para visibilidad por rol/permiso, modal, éxito, error citas futuras y solo lectura.

## 4. Verificación

- [x] 4.1 Ejecutar lint/tests/build relevantes backend y frontend en Docker.
- [x] 4.2 Ejecutar `openspec validate hu-09-dar-de-baja-paciente`.
- [ ] 4.3 Verificación manual UI de escenarios Gherkin HU-09.
- [ ] 4.4 Preparar commit HU-09 con archivos relevantes; sin P3009, sin docs QA/HUs no relacionadas, sin PR.
