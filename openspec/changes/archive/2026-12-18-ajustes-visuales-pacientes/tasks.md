## 1. Consulta de un paciente (backend)

- [x] 1.1 Crear `FindPatientService.findById`, que devuelve el paciente con la forma de `PatientSearchItem` reutilizando el mapeo de la búsqueda, con pruebas unitarias de encontrado y no encontrado.
- [x] 1.2 Agregar `GET /pets/:patientId` en `PatientsController`, con `pets:read`, `ParseUUIDPipe` y 404 «Paciente no encontrado».
- [x] 1.3 Prueba e2e: el endpoint responde y `GET /pets/species` y `GET /pets/breeds` siguen funcionando.
- [x] 1.4 Agregar `patientApi.findById` en el frontend, con su prueba.

## 2. Listado y panel de resumen

- [x] 2.1 Reemplazar el encabezado y la búsqueda por `PageHeader` y `SearchInput`, conservando las reglas de HU-12 y el mensaje sin resultados.
- [x] 2.2 Nueva tabla (paciente, especie y raza, sexo y edad, propietario, estado y «Ver») y quitar los iconos de la fila. Agregar el cálculo de edad con su prueba.
- [x] 2.3 Crear `PatientSummaryPanel` con las cifras, los datos, el propietario, los datos de la baja y «Abrir ficha clínica».
- [x] 2.4 Crear `usePatientStatusActions` y `PatientStatusDialogs` con `ConfirmDialog`, conservando los textos, las transiciones y el motivo obligatorio de la baja.
- [x] 2.5 Pie del panel con Editar, Inactivar, Activar y Dar de baja según el permiso y el estado. El panel y la fila muestran los datos nuevos después de cada acción.
- [x] 2.6 Crear `PatientEditPanel` (un `SidePanel` con `PatientEditForm`) y quitar el modal de edición.
- [x] 2.7 Actualizar `patients-page.test.tsx`, `patients-page.edit.test.tsx` y `patients-page.activate.test.tsx`.

## 3. Ficha del paciente

- [x] 3.1 Agregar la ruta `pets/:patientId` y crear `PatientRecordPage` con la carga por `findById`, la cabecera, el aviso de estado no activo y los estados de carga, error y no encontrado.
- [x] 3.2 Pestañas según permisos, guardadas en `?tab=`.
- [x] 3.3 Crear `ClinicalHistoryCard` con la lógica de `ClinicalHistoryModal`: tarjeta con la historia, correcciones ordenadas, registro dentro de la página si no hay historia y corrección en un `SidePanel`. Eliminar `ClinicalHistoryModal`.
- [x] 3.4 Pestaña Vacunación: dar el estilo nuevo a `PatientVaccinationsSection` y pasar el detalle, el historial y la edición a un `SidePanel` con las pestañas Detalle e Historial de cambios.
- [x] 3.5 Pestaña Datos del paciente con «Editar datos», que abre `PatientEditPanel`.
- [x] 3.6 Pruebas de la ficha: carga, 404, pestañas por permiso, registro y corrección de la historia, vacunación y edición. Actualizar `patient-vaccinations-section.test.tsx`.

## 4. Registro de paciente

- [x] 4.1 Agregar la ruta `pets/new` y crear `PatientRegisterPage` con las secciones Datos del paciente, Medidas y Propietario. Al guardar, ir a la ficha.
- [x] 4.2 Sexo y estado reproductivo con botones (`role="radiogroup"`), sin cambiar `schemas/patient.ts`.
- [x] 4.3 «+ Agregar» especie y raza en un `SidePanel` con `SpeciesForm` y `BreedForm`, según `species:create` y `breeds:create`. Lo creado queda seleccionado.
- [x] 4.4 Extraer `ClientRegisterForm` de `ClientRegisterPage` sin cambiar su comportamiento, y usarlo en «Crear cliente nuevo» (con `clients:create`). El cliente creado queda como propietario.
- [x] 4.5 Quitar el modal de registro de `PatientsPage`: «Registrar paciente» lleva a `/pets/new`.
- [x] 4.6 Actualizar `patient-form.test.tsx` y agregar las pruebas de la página: validaciones, creación de especie, raza y cliente, y redirección.

## 5. Verificación

- [x] 5.1 Pasar `npm test` del frontend y de la API, `make lint` y el chequeo de tipos.
- [x] 5.2 Revisión visual contra el prototipo a 1440 px y 1024 px.
- [x] 5.3 Prueba manual con Recepcionista, Veterinario, Técnico y Gerente: buscar, ver el resumen, cada acción de estado, abrir la ficha, registrar y corregir la historia, registrar y editar una vacuna, editar datos y registrar un paciente creando especie, raza y cliente.
- [x] 5.4 Incluir en la descripción del PR los selectores y las rutas que cambiaron, para QA.
