## 1. Preparación y alcance

- [x] 1.1 Obtener autorización explícita antes de modificar `prisma/schema` o crear/aplicar migraciones.
- [x] 1.2 Confirmar con el equipo que el Escenario 10 (vacunación anulada) queda fuera de HU-22 y depende de HU-24.
- [x] 1.3 Revisar el contrato de HU-21 (`vaccinations` API/UI) y definir el emparejamiento por nombre para registros antiguos sin `vaccineId`.

## 2. Datos y migración

- [x] 2.1 Agregar `vaccineId` nullable a `Vaccination` en `prisma/schema/vaccinations.prisma`.
- [x] 2.2 Crear el modelo append-only `VaccinationChange` con campo, valor anterior, valor nuevo, usuario y fecha/hora, más índices y FKs.
- [x] 2.3 Crear la migración Prisma de `vaccine_id` y `vaccination_changes` y ejecutar `prisma generate`.
  - Nota: aplicada en la base local `vet_manage` mediante upgrade in-place (se conservaron usuarios, personas, clientes, roles, permisos, productos y catálogos; `pets` estaba vacía). Backup previo en `/tmp/vet_manage_pre_hu22.dump` y `/tmp/vet_manage_pre_hu22_data.sql`.
- [x] 2.4 Verificar la migración en una base vacía y documentar el rollback (drop tabla/columna).

## 3. Backend: edición e historial

- [x] 3.1 Crear DTO de edición sin `appliedById`, `createdAt` ni `id`, de modo que el `ValidationPipe` global rechace campos de auditoría.
- [x] 3.2 Ampliar `VaccinationRepository` con búsqueda por vacunación y paciente, actualización, inserción de cambios y listado de historial.
- [x] 3.3 Implementar el servicio de edición: normalizar, comparar contra el registro actual, calcular diff por campo y detectar no-op.
- [x] 3.4 Reutilizar `vaccination-rules.ts` de HU-21 para validar obligatorios, fechas, nacimiento, dosis, lote, observaciones y vacuna del catálogo.
- [x] 3.5 En una transacción, actualizar la vacunación, insertar las entradas de historial y registrar `AuditLog` con acción `Actualizar`.
- [x] 3.6 Implementar el servicio de consulta de historial en orden cronológico y con formato de fecha/hora de la clínica.
- [x] 3.7 Exponer `PUT /pets/:patientId/vaccinations/:vaccinationId` con `vaccinations:update` y `GET .../changes` con `vaccinations:read`, incluyendo validación de pertenencia al paciente.
- [x] 3.8 Incluir `vaccineId` en la respuesta de vacunación y manejar la precarga de registros antiguos sin identificador.
- [x] 3.9 Agregar pruebas unitarias/e2e para escenarios 1 a 9, no-op, permisos, vacunación inexistente/de otro paciente y formato del historial.

## 4. Frontend: edición y historial

- [x] 4.1 Agregar al cliente API las operaciones de actualización y consulta de historial.
- [x] 4.2 Ampliar tipos y esquema de validación de vacunación para soportar edición reutilizando reglas y mensajes de HU-21.
- [x] 4.3 Implementar el formulario de edición precargado con fecha de aplicación, vacuna, laboratorio, lote, dosis, próxima vacuna y observaciones.
- [x] 4.4 Mostrar usuario que aplicó y fecha/hora de registro en modo solo lectura dentro del formulario.
- [x] 4.5 Agregar la acción `Editar` en la sección de vacunaciones, visible solo con `vaccinations:update`.
- [x] 4.6 Mostrar el historial de cambios en solo lectura con el detalle `Campo: "anterior" cambia a "nuevo"`, usuario y `DD-MM-AAAA HH:mm`, sin controles de edición/borrado.
- [x] 4.7 Manejar guardado exitoso, no-op, errores de validación, actualización de la fila y recarga del historial.
- [x] 4.8 Agregar pruebas frontend de acceso, precarga, campos read-only, no-op, validaciones e historial.

## 5. Verificación y entrega

- [x] 5.1 Ejecutar lint, build y pruebas del backend, incluyendo no regresión de HU-21.
- [x] 5.2 Ejecutar lint, build y pruebas del frontend.
- [x] 5.3 Verificar manualmente los criterios de aceptación de HU-22 (escenarios 1 a 9) y dejar constancia de que el Escenario 10 queda para HU-24.
  - Nota: smoke manual vía API contra la base local migrada: creación, edición, historial, no-op, 404 y persistencia. UI validada por build y pruebas automatizadas; el Escenario 10 queda para HU-24.
- [x] 5.4 Actualizar la documentación o artefactos OpenSpec si el contrato final difiere de esta propuesta.
