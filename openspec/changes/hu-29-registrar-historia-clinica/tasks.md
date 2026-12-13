## 1. Preparación y alcance

- [x] 1.1 Confirmar mapeo de permisos para HU-29/HU-33 (crear/consultar historia clínica) sin modificar RBAC/catálogo de roles sin autorización.
- [x] 1.2 Obtener autorización explícita antes de modificar `prisma/schema` o crear/ejecutar migraciones para historia clínica.
- [x] 1.3 Separar del alcance HU-29 el fix P3009 sin commitear en `development`; no incluirlo en commits de esta misión.

## 2. Datos y backend (requiere autorización de schema/migración)

- [x] 2.1 Agregar modelo Prisma de historia clínica con relación 1:1 a paciente, número autogenerado único, antecedentes, estado actual, usuario creador y timestamps.
- [x] 2.2 Crear migración Prisma y secuencia/estrategia de numeración; ejecutar solo con autorización.
- [x] 2.3 Implementar repositorio/servicio/DTOs para consultar, registrar historia clínica y registrar correcciones HU-29 (activo, validaciones 10-150, corrección con razón y auditoría, original intacto).
- [x] 2.4 Exponer endpoints API con guards JWT/permisos y envelope estándar; cubrir 401/403/404/409/400, incluyendo correcciones.
- [x] 2.5 Agregar pruebas unitarias/e2e backend para escenarios Gherkin de HU-29 y control de acceso.

## 3. Frontend pacientes/historial clínico

- [x] 3.1 Agregar columna `Acciones` en `/pets` con botón `Historial Clínico` para pacientes `ACTIVE`, conservando búsqueda, paginación y ficha actual.
- [x] 3.2 Crear componente de historial clínico con diseño base igual a la ficha de mascota seleccionada, mostrando datos del paciente y estado de historia clínica.
- [x] 3.3 Implementar formulario HU-29 (antecedentes, estado actual, guardar/cancelar) con validaciones 10-150, manejo de errores y actualización tras guardar.
- [x] 3.4 Dejar punto de extensión/coexistencia para HU-30 sin implementar atención clínica; usar HU-33 solo como referencia estructural.
- [x] 3.5 Agregar pruebas frontend (unitarias/integración) para acceso desde lista, validaciones, estados vacío/registrado y restricción por paciente no activo.

## 4. Verificación y entrega

- [x] 4.1 Ejecutar lint/tests relevantes de frontend y backend; documentar resultados y cualquier fallo ajeno.
- [ ] 4.2 Verificar manualmente flujo UI solicitado y criterios Gherkin de HU-29.
- [x] 4.3 Actualizar artefactos OpenSpec a estado de implementación cuando corresponda y preparar resumen de cambios/riesgos.
