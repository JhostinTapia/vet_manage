## Why

Hoy todo lo del paciente ocurre en `/pets`, dentro de modales que se abren unos sobre otros:
- La ficha es un modal con dieciséis datos en rejilla y la sección de vacunaciones pegada debajo.
- La historia clínica se abre en otro modal desde un icono de la fila.
- El registro y la edición son modales con el formulario completo.
- La tabla mezcla iconos de acción (historia, activar, inactivar) con la apertura de la ficha.

Quien atiende no tiene un lugar fijo donde ver la historia del paciente. Este cambio aplica a pacientes el prototipo aprobado del Módulo 1 («Pacientes», «Registrar / actualizar paciente», «Ficha e historia clínica» y «Vacunación»), con la base visual `common/ui/` que dejó el ajuste de clientes.

## What Changes

- **Listado (`/pets`)**:
  - Encabezado con «Registrar paciente», buscador con icono y tabla de seis columnas: paciente (avatar, nombre y código), especie y raza, sexo y edad, propietario, estado y «Ver».
  - Se quitan los iconos de la fila.
  - «Ver» abre un **panel de resumen** con peso, talla y edad, los datos básicos, el propietario, los datos de la baja y las acciones «Editar», «Inactivar», «Activar» y «Dar de baja», con los mismos permisos de hoy.
  - El panel tiene el botón principal «Abrir ficha clínica».
- **Ficha del paciente (nueva ruta `/pets/:patientId`)**: una página con cabecera fija (avatar, nombre, código, estado, especie y raza, edad, propietario) y tres pestañas:
  - **Historia clínica**: tarjeta única con el número HC, los antecedentes, el estado actual, quién la registró y la lista de correcciones. Desde ella se hace «Registrar historia clínica» si no existe y «Corregir antecedentes» en un panel lateral (HU-29).
  - **Vacunación**: la sección actual (HU-21, HU-22, HU-23) con el estilo nuevo. El detalle y el historial de cambios se abren en un panel lateral con dos pestañas.
  - **Datos del paciente**: los datos completos en solo lectura y «Editar datos» en un panel lateral (HU-08).
- **Registro (nueva ruta `/pets/new`)**:
  - Página de un solo formulario con las secciones Datos del paciente, Medidas y Propietario. Sexo y estado reproductivo se eligen con botones en lugar de desplegables.
  - Al terminar, abre la ficha del paciente nuevo.
  - Se puede crear sin salir del formulario:
    - Una especie, con `species:create`.
    - Una raza de la especie elegida, con `breeds:create`.
    - Un cliente, con `clients:create`, que queda seleccionado como propietario.
- **Diálogos**: inactivar, activar y dar de baja usan `ConfirmDialog`, con los mismos textos, transiciones y motivo obligatorio.
- **Backend**: nuevo `GET /api/v1/pets/:patientId` (permiso `pets:read`) que devuelve el paciente con la misma forma que un resultado de búsqueda. Es necesario para abrir la ficha por enlace o al recargar la página.

No cambia ninguna regla de negocio, validación ni mensaje.

## Capabilities

### New Capabilities
- `patient-detail-panel-ui`: panel de resumen del paciente en el listado, con sus acciones y el acceso a la ficha.
- `patient-record-page-ui`: ficha del paciente en `/pets/:patientId`, con las pestañas Historia clínica, Vacunación y Datos del paciente.
- `patient-registration-page-ui`: página de registro de paciente con creación sin salir del formulario de especie, raza y cliente.
- `patient-profile-query`: consulta de un paciente por su identificador.

### Modified Capabilities
- `patient-inactivation-ui`: la acción «Inactivar» se mueve de la fila al panel de resumen. La confirmación y los mensajes no cambian.

## Impact

- **Actor**: Recepcionista, Gerente, Veterinario y Técnico Veterinario.
- **HU relacionadas**: HU-07, 08, 09, 10, 11, 12, 21, 22, 23 y 29. Se conservan todos sus criterios.
- **Frontend**:
  - `modules/pets/pages/patients-page.tsx` se divide en listado, ficha y registro.
  - `modules/pets/components/*`: el formulario, la edición y la historia clínica dejan de ser modales.
  - `modules/vaccinations/components/*`: solo cambia el estilo y el panel de detalle.
  - `app/router.tsx`: dos rutas nuevas.
- **Backend**: un endpoint de lectura en `PatientsController`, con su servicio y sus pruebas. No cambia la base de datos.
- **Pruebas**: se ajustan `patients-page*.test.tsx`, `patient-form.test.tsx` y `patient-vaccinations-section.test.tsx` al nuevo recorrido. Se agregan pruebas de la ficha, del registro y del endpoint.
- **Fuera de este cambio**:
  - La línea de tiempo de atenciones, procedimientos y vacunas dentro de la historia (HU-33): necesita un endpoint propio y va en su HU.
  - La pestaña Desparasitación (HU-25 a HU-28), que aún no existe.
  - La anulación de vacunas (HU-24).
  - El aviso de cita en curso con «Atender», que pertenece al módulo de citas.
  - El ajuste visual de la atención clínica y la receta, que irá en su propio cambio.
- **Dependencias**: parte de la rama de clientes (PR #74), porque usa `common/ui/`. Hay que actualizarla con `development` cuando ese PR se fusione.
