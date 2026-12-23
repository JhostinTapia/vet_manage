## Context

- **Referencia visual**: el prototipo aprobado del Módulo 1, en las pantallas «Pacientes», «Registrar / actualizar paciente», «Ficha e historia clínica» y «Vacunación», con el mismo sistema visual de clientes.
- **Estado actual**:
  - `PatientsPage` (712 líneas) concentra la búsqueda, la tabla, la ficha, el registro, la edición, las confirmaciones de estado y la apertura de `ClinicalHistoryModal`.
  - `PatientVaccinationsSection` se monta dentro de la ficha modal.
- **Base disponible**:
  - `common/ui/`, del ajuste de clientes: `PageHeader`, `SearchInput`, `SegmentedTabs`, `StatusTag`, `Avatar`, `SidePanel`, `ConfirmDialog` y `EmptyState`.
  - Las clases `vm-*` y `.vm-scope`.
- **API disponible**:
  - `GET /pets` (búsqueda), `POST /pets`, `PATCH /pets/:id`, y `/inactivate`, `/activate` y `/deactivate`.
  - `GET` y `POST /pets/:id/clinical-history`, y `POST .../corrections`.
  - Vacunaciones: `/pets/:id/vaccinations`.
  - Especies, razas y clientes ya tienen `POST`.
- **Lo que falta**: no hay un endpoint que devuelva un paciente por su identificador. La ficha modal funciona porque recibe el objeto de la búsqueda.

## Goals / Non-Goals

**Goals:**
- Dar al paciente una página propia (`/pets/:patientId`) donde la historia clínica sea lo primero que se ve.
- Llevar el registro a una página (`/pets/new`) y permitir crear la especie, la raza o el cliente que falte sin salir de ella.
- Repetir en el listado el patrón de clientes: tabla limpia y panel de resumen con las acciones.
- Conservar los nombres accesibles de las acciones y los mensajes, para cambiar lo mínimo en las pruebas.

**Non-Goals:**
- La línea de tiempo de la historia (HU-33), la lógica/API de desparasitación (HU-25 a HU-28) y la anulación de vacunas (HU-24).
- El rediseño de la atención clínica y la receta.
- Cambiar las reglas de negocio base del backend (en frontend se reforzó `schemas/patient.ts` con mínimos de peso `0.05 kg` y talla `1 cm` y validación por campo al salir).

## Decisions

### 1. `GET /pets/:patientId` para la ficha
- **Ruta**: nuevo `@Get(':patientId')` en `PatientsController`, con `pets:read` y `ParseUUIDPipe`.
- **Servicio**: `FindPatientService.findById`, que reutiliza el `include` y el mapeo de la búsqueda (`patient-response.ts`) para devolver `PatientSearchItem`. Responde 404 «Paciente no encontrado».
- **Orden de rutas**: `SpeciesController` y `BreedController` se registran antes que `PatientsController` en `PetsModule`, así que `GET /pets/species` y `GET /pets/breeds` siguen respondiendo primero. Una prueba e2e lo asegura.
- **Alternativa descartada**: pasar el paciente por el `state` del router. Se pierde al recargar la página y no permite llegar a la ficha desde un enlace, por ejemplo desde la atención clínica o la receta.

### 2. Separar `PatientsPage` en páginas y componentes
| Archivo | Responsabilidad |
|---|---|
| `pages/patients-page.tsx` | Búsqueda, tabla, paginación y panel de resumen |
| `pages/patient-record-page.tsx` | Ficha: cabecera y pestañas |
| `pages/patient-register-page.tsx` | Registro |
| `components/patient-summary-panel.tsx` | Panel de resumen con las acciones |
| `components/patient-status-dialogs.tsx` | Inactivar, activar y dar de baja con `ConfirmDialog` |
| `components/patient-edit-panel.tsx` | `SidePanel` con `PatientEditForm` (se reutiliza en el listado y en la ficha) |
| `components/clinical-history-card.tsx` | Tarjeta de la historia, con registro y corrección |
| `hooks/use-patient-status-actions.ts` | Llamadas, toasts y errores de las acciones de estado, compartidos por el panel y la ficha |

`ClinicalHistoryModal` se elimina. Su lógica de validación, registro y corrección pasa a `clinical-history-card.tsx` sin cambios.

### 3. Listado
- **Columnas**:
  - Paciente: avatar con icono de huella, nombre y código.
  - Especie y raza.
  - Sexo y edad: la edad se calcula de `birthDate` en años o meses.
  - Propietario: nombre y cédula.
  - Estado.
  - «Ver», con `aria-label="Ver resumen de {nombre}"`.
- Toda la fila abre el panel, como ahora.
- La búsqueda conserva las reglas de HU-12: no se busca con el campo vacío, se normalizan tildes y mayúsculas, y se mantiene el mismo mensaje cuando no hay resultados.
- No se agregan tarjetas de resumen ni filtros de estado, porque la API no los ofrece y el prototipo no los usa.

### 4. Panel de resumen
- **Contenido**:
  - Cabecera con avatar, nombre, código y estado.
  - Botón principal «Abrir ficha clínica», que lleva a `/pets/:id`.
  - Tres cifras: peso, talla y edad.
  - Lista con especie y raza, sexo, estado reproductivo, color y fecha de nacimiento.
  - Bloque del propietario: nombre, cédula y estado del cliente.
  - Datos de la baja, si el paciente está `DEACTIVATED`.
- **Pie**, con las mismas condiciones de permiso y estado que hoy:
  - «Editar» con `pets:update` si no está de baja.
  - «Inactivar» con `pets:inactivate` si está `ACTIVE`.
  - «Activar» con `pets:activate` si está `INACTIVE`.
  - «Dar de baja» con `pets:deactivate` si no está de baja.
- **Al terminar una acción**, el panel y la fila muestran los datos nuevos sin recargar la página.

### 5. Ficha `/pets/:patientId`
- **Cabecera**:
  - Ruta de navegación: Pacientes › nombre.
  - Avatar, nombre, código y estado.
  - Especie y raza, edad, sexo, y el propietario con su teléfono.
  - Si el paciente no está activo, un aviso con su estado. La historia y las vacunas se ven en solo lectura, como hoy.
- **Pestañas** con línea inferior (estilo prototipo):
  - Historia clínica, Vacunación, Desparasitación (placeholder para Sprint 4) y Datos del paciente.
  - La pestaña activa se guarda en `?tab=` para poder enlazarla.
  - Solo se muestran las pestañas que el usuario puede ver: `medical-history:read`, `vaccinations:read` y `pets:read`.
- **Historia clínica**:
  - **Con historia**: tarjeta con el número HC, la fecha y quién la registró, los antecedentes y el estado actual, y «Corregir antecedentes» (con `medical-history:create` y paciente activo). Debajo, las correcciones de la más reciente a la más antigua, con el motivo, el texto corregido, el usuario y la fecha.
  - **Sin historia**: estado vacío con el formulario de registro dentro de la página. Ya no se abre otro modal.
  - **Corrección**: se hace en un `SidePanel` que muestra el antecedente actual en solo lectura y pide el motivo y el nuevo texto.
- **Vacunación**:
  - `PatientVaccinationsSection` con el estilo nuevo: banner de próxima dosis, encabezado «Esquema de vacunación» con «Registrar vacunación», tabla y estado vacío.
  - El registro, el detalle, el historial de cambios y la edición de vacunas se abren en un `SidePanel`.
- **Datos del paciente**: los datos completos en una lista de dos columnas, con el propietario y los datos de la baja, y «Editar datos», que abre `PatientEditPanel`.
- **Errores**:
  - 404: estado vacío «Paciente no encontrado» con un enlace a Pacientes.
  - 403: lo maneja `RequirePermission`.

### 6. Registro `/pets/new`
- **Secciones** con el mismo diseño de dos columnas que el registro de clientes:
  - **Datos del paciente**: nombre; especie y raza, cada una con «+ Agregar»; sexo (Macho o Hembra); fecha de nacimiento; estado reproductivo (tres opciones) y color.
  - **Medidas**: peso y talla.
  - **Propietario**: `ClientPicker`, con «Crear cliente nuevo».
- **Creación sin salir del formulario**:
  - Especie y raza: un `SidePanel` pequeño que reutiliza `SpeciesForm` y `BreedForm`. Al guardar, la especie o la raza nueva queda seleccionada.
  - Cliente: un `SidePanel` con los campos de `ClientRegisterPage`. Se extrae un `ClientRegisterForm` reutilizable de `modules/clients`. Al guardar, el cliente queda como propietario.
  - Cada botón solo aparece con su permiso.
- **Acciones**:
  - Pie con «Cancelar» y «Guardar paciente».
  - Al guardar, toast de éxito y navegación a `/pets/:id`.
  - Si el usuario no puede ver la ficha, vuelve a `/pets`.
- **Alternativa descartada**: mantener el registro en un modal. Con la creación sin salir del formulario quedarían modales encima de otro modal.

### 7. Rutas y navegación
- `pets/new` lleva `RequirePermission pets:create`.
- `pets/:patientId` lleva `RequirePermission pets:read`.
- `pets/new` se declara antes que `pets/:patientId`.

## Risks / Trade-offs

| Riesgo | Mitigación |
|---|---|
| Con `GET /pets/:patientId`, una ruta futura como `GET /pets/algo` podría quedar tapada. | `ParseUUIDPipe`, el orden de los controladores y una prueba e2e de `/pets/species` y `/pets/breeds`. |
| El cambio es grande (listado, ficha y registro). | Va por fases que se pueden probar por separado. El PR puede dividirse en dos: listado y ficha; registro. |
| Las pruebas de HU-08, HU-09, HU-10, HU-11 y HU-22 abren la ficha modal. | Actualizar los recorridos. Los nombres accesibles de las acciones no cambian. |
| Crear un cliente sin salir del formulario duplica código del registro de clientes. | Extraer `ClientRegisterForm` y usarlo en los dos lugares. |
| La rama depende del PR #74. | Actualizarla con `development` cuando ese PR se fusione, antes de abrir el PR. |

## Migration Plan

- El cambio se despliega solo, sin migraciones ni banderas.
- El endpoint nuevo es de solo lectura.
- Si hay que revertirlo, se revierte el PR.

## Open Questions

- ¿La ficha debe mostrar las acciones de estado (inactivar, activar, dar de baja) además del panel del listado? Por ahora solo «Editar datos», para no duplicarlas.
- ¿Quién implementa HU-33 (la línea de tiempo)? La pestaña Historia clínica deja el espacio debajo de la tarjeta para ese componente.
