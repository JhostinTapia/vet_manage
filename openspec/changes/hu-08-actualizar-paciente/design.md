## Context

- `RegisterPatientService` (HU-07) ya valida los campos del paciente con mensajes definidos en `PATIENT_MESSAGES` y usa `parseBirthDate` (`birth-date.ts`, zona horaria de la clínica).
- La ficha del paciente (HU-12) es un diálogo de solo lectura en `patients-page.tsx`.
- El patrón de edición ya existe en clientes (HU-02, `UpdateClientService`): un servicio por operación, validación previa, transacción y auditoría con los campos cambiados.

## Goals / Non-Goals

**Goals:**
- Editar los 9 campos permitidos con las mismas reglas que el registro.
- No permitir cambios parciales: o se guardan todos los cambios válidos, o ninguno.
- Auditar solo lo que cambió.

**Non-Goals:**
- Cambiar el cliente asociado o el código (fuera de esta HU).
- Cambiar el estado del paciente (HU-09, HU-10 y HU-11).
- Historial de peso (el peso vigente es el último guardado).

## Decisions

1. **Reglas compartidas con HU-07**
   - Se extraen de `register-patient.service.ts` a `services/patients/patient-rules.ts`: mensajes, enumeraciones, límites (`MEASURE_MAX = 9999.99`, nombre 100, color 50) y funciones de validación.
   - `RegisterPatientService` pasa a usarlas sin cambiar su comportamiento (sus pruebas deben seguir pasando).

2. **Semántica del PATCH**
   - Un campo ausente no se modifica. Un campo presente se valida; si es obligatorio y llega vacío, responde 400 «Por favor, complete todos los campos obligatorios» con la lista de campos.
   - `color` vacío o `null` se guarda como `null` (campo opcional, Esc. 4).
   - `clientId`, `code` y `status` no forman parte del DTO. El `ValidationPipe` global (`whitelist` + `forbidNonWhitelisted`) rechaza con 400 una petición que los incluya, y el servicio nunca los escribe.

3. **Orden de validación**
   1. Paciente: 404 «Paciente no encontrado»; si está «De baja», 409 «No se puede editar un paciente dado de baja».
   2. Campos: obligatorios vacíos, formato de fecha (400 «Fecha de nacimiento inválida»), peso y talla (400 con el campo inválido), largos máximos, género y estado reproductivo.
   3. Especie y raza: solo si cambian. Una especie o raza nueva debe existir y estar activa, y la raza debe pertenecer a la especie final. Si el paciente ya tenía una especie o raza que luego se inactivó, puede conservarla al editar otros campos.

4. **Sin cambios**
   - Si los valores enviados son iguales a los guardados, responde 200 con el mismo mensaje, sin escribir ni auditar.

5. **Transacción y auditoría**
   - Lectura, validación de especie y raza, actualización y auditoría en una sola transacción.
   - Auditoría: acción «Actualizar», módulo «Pacientes», registro afectado `nombre (código)`, `previousValue` y `newValue` solo con los campos modificados (especie y raza por nombre, fecha como `DD-MM-AAAA`).

6. **Respuesta**
   - `success(patient, 'Datos del paciente actualizados exitosamente')` con el mismo formato que la búsqueda de HU-12, para que la ficha se actualice sin recargar.

7. **Frontend**
   - `PatientForm` recibe un modo `edit`: precarga los datos, muestra el código y el cliente en solo lectura y envía solo los campos modificados.
   - Botón «Editar» en la ficha, visible con `pets:update` y estado distinto de `DEACTIVATED`.

## Risks / Trade-offs

- [Refactor de reglas de HU-07] → Se mueve el código sin cambiar mensajes; las pruebas de registro existentes son la red de seguridad.
- [Especie o raza inactivas en datos existentes] → Se permite conservarlas para no bloquear la edición de otros campos.
- [Dos usuarios editando a la vez] → Gana el último en guardar; la auditoría deja ambos cambios. No se agrega control de versiones en esta HU.

## Open Questions

- El mensaje del 409 para pacientes «De baja» no está en la HU (la pantalla oculta «Editar»); se usa «No se puede editar un paciente dado de baja».
