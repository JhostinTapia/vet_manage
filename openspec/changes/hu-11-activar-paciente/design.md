## Context

- HU-05 (activar cliente) ya resolvió el mismo problema para clientes: idempotencia, rechazo del dado de baja, auditoría con la transición de estado y botón con confirmación.
- La ficha del paciente (HU-12) es un diálogo de solo lectura en `/pets`.
- El formulario de citas (`appointment-register-page.tsx`) muestra solo las mascotas `ACTIVE` del cliente, y `appointments.repository.ts` rechaza un paciente no activo.

## Goals / Non-Goals

**Goals:**
- Pasar un paciente de «Inactivo» a «Activo» con auditoría de fecha y usuario.
- No permitir activar a un paciente dado de baja, ni por la pantalla ni por la API.

**Non-Goals:**
- Inactivar pacientes (HU-10) o darlos de baja (HU-09).
- Cambios en el Módulo 2.

## Decisions

1. **Un servicio por operación**
   - `services/patients/activate-patient.service.ts` con `activate(patientId, actorId)`. Si más adelante HU-10 crea su propio servicio, ambos pueden convivir o unirse sin romper la API.

2. **Reglas**
   - 404 «Paciente no encontrado» si no existe.
   - `DEACTIVATED` → 400 «No se puede activar un paciente dado de baja» (código `PATIENT_STATUS_DEACTIVATED`), sin escribir ni auditar. Se usa 400 como en HU-05 para clientes.
   - `ACTIVE` → 200 con «Paciente activado exitosamente», sin escribir ni auditar (idempotente).
   - `INACTIVE` → `ACTIVE` en una transacción con la auditoría.

3. **Fecha y usuario de la activación (Esc. 3)**
   - Se registran en la auditoría (`createdAt`, usuario y rol), con `previousValue { status: 'Inactivo' }` y `newValue { status: 'Activo' }`. No se modifican otros datos del paciente.

4. **Frontend**
   - Botón «Activar» en la ficha, solo con `pets:activate` y estado `INACTIVE`.
   - Diálogo de confirmación con la transición «Inactivo → Activo»; al confirmar, la ficha y la fila pasan a «Activo» y se muestra el mensaje. «Cancelar» no llama a la API.

## Risks / Trade-offs

- [HU-10 sin implementar] → Solo se puede probar con pacientes inactivos de la semilla de QA («Nube Inactiva»). Se deja indicado en las tareas.
- [Dos activaciones simultáneas] → La segunda encuentra el paciente activo y responde sin auditar; no hay registros duplicados.
