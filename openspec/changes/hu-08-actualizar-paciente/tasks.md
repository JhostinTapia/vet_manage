## 1. Reglas compartidas (API)

- [x] 1.1 Extraer mensajes, enumeraciones, límites y validaciones de `register-patient.service.ts` a `services/patients/patient-rules.ts`, sin cambiar comportamiento; agregar `patientNotFound` («Paciente no encontrado»), `updated` («Datos del paciente actualizados exitosamente») y `deactivatedNotEditable` («No se puede editar un paciente dado de baja»).
- [x] 1.2 Confirmar que `register-patient.service.spec.ts` sigue pasando sin cambios.

## 2. Servicio y ruta (API)

- [x] 2.1 Crear `dtos/patients/update-patient.dto.ts` con los 9 campos opcionales (sin `clientId`, `code` ni `status`).
- [x] 2.2 Crear `services/patients/update-patient.service.ts`: 404, 409 para «De baja», validación completa antes de escribir, especie y raza solo si cambian, sin cambios → 200 sin escribir, transacción con auditoría de los campos modificados.
- [x] 2.3 Agregar `PATCH /pets/:patientId` en `patients.controller.ts` con `@RequirePermissions('pets:update')` y `ParseUUIDPipe`; registrar el servicio en `pets.module.ts`.
- [x] 2.4 Pruebas unitarias del servicio:
  - positivos: un campo, varios campos, peso/talla/estado reproductivo, color vacío, paciente inactivo, sin cambios;
  - negativos: obligatorios vacíos, fecha inválida (inexistente, futura, formato), peso/talla 0, negativo o no numérico sin cambio parcial, especie/raza inexistente, inactiva o no relacionada, 404, 409, auditoría que falla;
  - valor límite: peso 0,01 y 9999,99 contra 10000; nombre 100/101; color 50/51; fecha hoy/mañana;
  - auditoría solo con los campos modificados.
- [x] 2.5 Pruebas del controlador: permiso `pets:update`, delegación con el id del usuario y 400 si llegan `clientId` o `code`.
- [x] 2.6 Prueba de catálogo de roles: `pets:update` solo en Recepcionista, Gerente y Veterinario.

## 3. Frontend

- [x] 3.1 Agregar `updatePatient(patientId, changes)` en el servicio de pacientes con su prueba.
- [x] 3.2 `PatientForm` en modo edición: precarga, código y cliente en solo lectura, envío solo de los campos modificados.
  - Se implementó como un componente aparte (`patient-edit-form.tsx`) que reutiliza las reglas y el campo de `patient-form.tsx`, para no complicar el registro.
- [x] 3.3 Botón «Editar» en la ficha (con `pets:update` y estado distinto de «De baja»); al guardar, actualizar la ficha y la fila, y mostrar el mensaje.
- [x] 3.4 Pruebas: «Editar» visible según permiso y estado, guardado exitoso, campos obligatorios, error de la API, cancelar, y peso 0,01/0 en el cliente.

## 4. Verificación

- [x] 4.1 API y frontend: pruebas, lint, `tsc` y build.
  - Host: API 1080 pruebas; frontend 588 pruebas (con `--maxWorkers=2`; con todos los hilos hay tiempos de espera intermitentes en pruebas de otros módulos); lint, `tsc` y build sin errores.
- [ ] 4.2 Prueba e2e contra la base real: a cargo de QA.
