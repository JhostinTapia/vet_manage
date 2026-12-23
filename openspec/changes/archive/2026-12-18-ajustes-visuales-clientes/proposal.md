## Why

Las pantallas de clientes funcionan, pero cuesta usarlas. La tabla tiene ocho columnas y cuatro iconos de acción por fila. Las mascotas se despliegan dentro de la misma tabla. Editar, inactivar y dar de baja se abren en modales distintos que no comparten estilo. El formulario de registro divide los datos en dos tarjetas, y una de ellas solo muestra un rol que no se puede cambiar. Este cambio aplica a clientes el prototipo aprobado del Módulo 1 («VetManage — Prototipos Módulo 1»), con el estilo azul claro, sin tocar las reglas de negocio ni la API.

## What Changes

- **Listado (`/clients`)**:
  - Encabezado con título, descripción y botón «Registrar cliente».
  - Barra con buscador con icono y filtro de estado en pestañas (Todos, Activos, Inactivos, De baja).
  - Tabla de cinco columnas: cliente, con avatar de iniciales y correo debajo del nombre; identificación; teléfono; estado; y botón «Ver».
  - Se quitan de la tabla la dirección, el correo como columna propia, los iconos de acción y la fila desplegable de mascotas.
- **Panel de detalle (nuevo)**:
  - Panel lateral derecho que se abre con «Ver».
  - Muestra los datos de contacto, las mascotas vinculadas y, si el cliente está de baja, la fecha, el responsable y el motivo.
  - Reúne las acciones que hoy están en la fila: «Editar», «Inactivar», «Activar» y «Dar de baja», con los mismos permisos y estados que ahora.
- **Edición (HU-02)**:
  - Se hace dentro del mismo panel, en modo edición, en lugar del modal actual.
  - Conserva la identificación en solo lectura, el correo bloqueado para el personal, las validaciones y los mensajes.
- **Confirmaciones (HU-03, HU-04, HU-05)**:
  - Inactivar, activar y dar de baja usan un mismo componente de diálogo con el nuevo estilo.
  - Se conservan los textos, la transición de estado y el motivo obligatorio de la baja.
- **Registro (`/clients/new`, HU-01)**:
  - Formulario de una sola página dividido en secciones: Identificación, Datos personales, Contacto y Dirección.
  - El tipo de identificación se elige con dos botones (Cédula o RUC) en lugar de un desplegable.
  - La tarjeta de roles se reemplaza por una nota: «Se enviará una contraseña temporal al correo registrado para que el cliente acceda al sistema».
  - Las acciones quedan al pie: «Cancelar» y «Guardar cliente».
- **Base visual compartida del Módulo 1 (nueva, en `src/common/ui/`)**:
  - Componentes reutilizables para los siguientes ajustes visuales: encabezado de página, etiqueta de estado, avatar, buscador, pestañas, panel lateral, diálogo y estado vacío.
  - Los tokens de color y la tipografía son aditivos: no cambian las clases globales que usan inventario ni agenda.

No cambia ningún endpoint, permiso, validación ni mensaje de negocio.

## Capabilities

### New Capabilities
- `client-detail-panel-ui`: panel lateral de detalle del cliente, con datos, mascotas, datos de baja y acciones según el permiso y el estado.

### Modified Capabilities
- `client-activation-ui`: la acción «Activar» se mueve de la fila de la tabla al panel de detalle. La confirmación y los mensajes no cambian.
- `client-inactivation-ui`: la acción «Inactivar» se mueve de la fila al panel de detalle. La confirmación y los mensajes no cambian.
- `client-update-ui`: «Editar» se mueve al panel de detalle y el formulario se muestra dentro del panel en lugar de un modal. Las validaciones y los mensajes no cambian.

## Impact

- **Actor**: Recepcionista, Veterinario, Gerente y Administrador (quienes consultan y gestionan clientes).
- **HU relacionadas**: HU-01, HU-02, HU-03, HU-04, HU-05 y HU-06. No se agregan criterios nuevos y todos los actuales se conservan.
- **Frontend**:
  - `modules/clients/pages/clients-page.tsx` y su CSS.
  - `modules/clients/pages/client-register-page.tsx` y su CSS.
  - `modules/clients/components/*`: se cambia el modal de edición por un formulario reutilizable y el modal de baja pasa al diálogo común.
  - Nuevos `common/ui/*`.
  - `styles/index.css`, solo con tokens aditivos.
- **Pruebas**: se ajustan `clients-page.test.tsx`, `client-edit-modal.test.tsx`, `client-deactivate-modal.test.tsx` y `client-register-page.test.tsx` al nuevo recorrido (abrir el detalle antes de una acción). Los nombres accesibles de las acciones no cambian.
- **Backend y base de datos**: sin cambios.
- **Dependencias**:
  - La fuente Plus Jakarta Sans se agrega por enlace en `index.html`.
  - El botón «Registrar mascota» desde el panel queda fuera de este cambio: necesita que pacientes acepte un cliente preseleccionado y se hará en el ajuste visual de pacientes.
