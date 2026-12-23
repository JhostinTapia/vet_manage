## Context

- **Referencia visual**: el prototipo aprobado del Módulo 1, en las pantallas «Clientes» (listado con panel de detalle) y «Registrar cliente». Su sistema visual («Cercana y clara») es este:
  - **Colores**:
    - Primario `#3D6CE9`, hover `#2F57C8`, tintes `#EDF2FF` y `#DCE7FF`.
    - Fondo `#F6F8FC` y bordes `#E6EAF2`.
    - Texto `#1C2536` y secundario `#5F6B7A`.
    - Éxito `#E9F8F1`/`#1E7A52`, aviso `#FFF4E5`/`#96600F`, peligro `#C2414B`/`#FFF0F0`.
  - **Formas y escala calibrada (`common/ui/ui.css`)**: radios de 10 a 16 px, sombra de tarjeta suave y tipografía Plus Jakarta Sans calibrada para convivir con la barra lateral actual:
    - Título de página `24px` (800), descripción `13.5px`, breadcrumb `12px` (`gap: 10px` y `margin-bottom: 6px` en el breadcrumb).
    - Cuerpo, tablas, inputs y botones en `13px`; encabezados de tabla `11px`; tags `11.5px`; etiquetas `12px`.
    - Controles: botones `36px` (`30px` pequeños), inputs `38px`, avatares `32px` (tabla) y `44px` (panel).
    - Los paneles laterales (`SidePanel`) usan cabecera con `padding-top: 28px`, datos de contacto en lista limpia con iconos suaves (`#EDF2FF`, texto regular `400`, sin borde exterior) y pie de acciones distribuido con iconos en cada botón.
- **Estado actual**:
  - `ClientsPage` (648 líneas) concentra el listado, la fila desplegable de mascotas, el diálogo de estado y los iconos de acción.
  - `ClientEditModal` y `ClientDeactivateModal` tienen su propio CSS.
  - Las clases globales `.button`, `.field`, `.catalog-card`, `.product-table`, `.page-heading` y `.status-badge` de `styles/index.css` también las usan inventario, agenda, catálogos y usuarios.
- **Datos disponibles**:
  - `GET /clients` devuelve `ClientListItem`, con contacto, estado y datos de baja.
  - `GET /clients/:id/pets` devuelve las mascotas.
  - El panel no necesita un endpoint nuevo.

## Goals / Non-Goals

**Goals:**
- Aplicar el prototipo a `/clients` y `/clients/new` conservando todos los criterios de HU-01 a HU-06.
- Crear la base de componentes `common/ui/` que reutilizarán los siguientes ajustes visuales del Módulo 1: pacientes, catálogos, usuarios e historia clínica.
- Mantener los nombres accesibles actuales («Editar», «Inactivar», «Activar», «Dar de baja», «Buscar clientes») para que las pruebas cambien lo mínimo.

**Non-Goals:**
- Cambiar la API, los permisos, las validaciones de `form-rules.ts` o los mensajes.
- Rediseñar la barra lateral (`app-shell`), porque es compartida por los tres módulos. Va en un cambio aparte, acordado con el grupo.
- Cambiar las clases globales que usan los otros módulos.
- «Registrar mascota» desde el panel. Depende del ajuste de pacientes.

## Decisions

### 1. Componentes nuevos en `common/ui/`, con estilos propios
Se crean componentes pequeños con clases con prefijo `vm-`, en `common/ui/ui.css`:

| Componente | Uso |
|---|---|
| `PageHeader` | Ruta de navegación, título, descripción y acciones |
| `StatusTag` | Etiqueta con punto de color, con los tonos `success`, `warning`, `neutral`, `danger` e `info` |
| `Avatar` | Iniciales con un color pastel derivado del nombre |
| `SearchInput` | Campo con icono que envía con Enter |
| `SegmentedTabs` | Pestañas de filtro con `role="tablist"` |
| `SidePanel` | Panel lateral derecho con `role="dialog"`, foco atrapado, cierre con Esc y con el fondo, cabecera, cuerpo con desplazamiento y pie fijo |
| `ConfirmDialog` | Diálogo centrado con título, contenido libre, «Cancelar» y una acción de tono primario o de peligro, y un estado de envío |
| `EmptyState` | Mensaje de lista vacía con una acción opcional |

- **Alternativa descartada**: modificar `.button`, `.field` y las demás clases globales. Cambiaría también inventario y agenda, que son de otros grupos.
- Los botones nuevos usan `vm-btn`, `vm-btn--primary`, `vm-btn--secondary` y `vm-btn--danger`.

### 2. Tokens aditivos y tipografía con alcance
- Se agregan al `@theme` de `styles/index.css` los tokens `--color-vm-*` sin borrar los existentes.
- La fuente Plus Jakarta Sans se carga en `index.html` y se aplica con la clase `.vm-scope`, que envuelve las páginas ya migradas. Así las pantallas de otros módulos no cambian de fuente.
- Si el grupo acuerda usarla en toda la app, basta con moverla a `:root`.

### 3. Listado con panel en lugar de fila desplegable
- **Tabla**:
  - Columnas: Cliente (avatar, nombre y correo), Identificación (tipo y número), Teléfono, Estado y una acción «Ver».
  - «Ver» lleva `aria-label="Ver detalle de {nombre}"`.
  - Toda la fila se puede pulsar para abrir el panel, y el botón conserva el acceso por teclado.
- **Filtro de estado**: `SegmentedTabs` con Todos, Activos, Inactivos y De baja, que reemplaza al `select`. No muestra contadores, porque la API solo devuelve el total del filtro activo; agregarlos exigiría tres consultas extra.
- **Búsqueda**:
  - Se envía con Enter o con el botón «Buscar», y se mantiene la validación de dos caracteres y su mensaje.
  - «Limpiar» aparece solo cuando hay un término de búsqueda.
- **Paginación**: el mismo comportamiento, con el estilo nuevo.

### 4. Componente `ClientDetailPanel`
- **Props**: `client`, `permissions`, `onEdit`, `onStatusChange`, `onDeactivate` y `onClose`.
- **Contenido**:
  - **Cabecera**: avatar, nombre, etiqueta de estado y tipo con número de identificación.
  - **Contacto**: correo, teléfono formateado con `formatPhone` y dirección.
  - **Mascotas**: se cargan con `clientsApi.pets` al abrir el panel y muestran nombre, código, especie y raza. Tienen estados de carga, error y vacío («Sin mascotas vinculadas»).
  - **Baja**: si el cliente está `DEACTIVATED`, se muestra la fecha (con el `formatDate` actual), el responsable y el motivo.
- **Pie**, con la misma lógica de permisos y estado que hoy tiene cada fila:
  - «Editar» si tiene `clients:update` y el cliente no está de baja.
  - «Inactivar» si tiene `clients:inactivate` y el cliente está `ACTIVE`.
  - «Activar» si tiene `clients:activate` y el cliente está `INACTIVE`.
  - «Dar de baja» si tiene `clients:deactivate` y el cliente no está de baja.
- **Al terminar una acción**, el panel muestra los datos y el estado nuevos sin cerrarse.
  - Si la acción cambia el filtro activo, por ejemplo al inactivar mientras se ven solo los activos, se recarga la lista como ahora y el panel se cierra.

### 5. Edición dentro del panel
- `ClientEditModal` se divide en dos partes:
  - `ClientEditForm`: campos, validación y envío, con la misma lógica de `toEditForm`, `validateClientUpdate`, `buildClientUpdateInput` y `describeApiError`.
  - El contenedor, que ahora es el `SidePanel`.
- «Editar» cambia el panel a modo edición. «Cancelar» vuelve al modo detalle sin llamar a la API. «Guardar Cambios» guarda, vuelve al detalle y muestra el toast `UPDATED`.
- Esc o cerrar el panel con cambios sin guardar descarta los cambios, igual que hoy el modal.

### 6. Diálogos de estado y baja
- `ConfirmDialog` reemplaza el diálogo de estado que está dentro de `ClientsPage` y el contenedor de `ClientDeactivateModal`.
- Se conservan:
  - Los títulos y las descripciones de `STATUS_ACTIONS`.
  - La transición de estado que se muestra.
  - El motivo obligatorio de la baja y sus validaciones.
  - Que los errores de la API en la baja se muestran dentro del diálogo.

### 7. Registro de una sola página
- **Secciones**: Identificación, Datos personales, Contacto y Dirección a ancho completo (`width: 100%`). Cada sección tiene un título y una breve ayuda en la columna izquierda (`220px`) y sus campos en dos columnas a la derecha (`Identificación`: selector + número; `Datos personales`: nombres + apellidos; `Contacto`: correo + teléfono; `Dirección`: campo completo + nota).
- **Tipo de identificación**: dos botones (Cédula o RUC) con `role="radiogroup"` a ancho completo de su columna (`1fr 1fr`, altura `38px`). Al cambiar de tipo se limpia el número, como ahora.
- **Rol y acceso**: la nota informativa sobre la contraseña temporal reemplaza a la tarjeta de roles. El rol `client` se sigue enviando con `buildClientInput`, sin cambios.
- **Pie**: «Cancelar» y «Guardar cliente», con el mismo flujo de toast y redirección.

## Risks / Trade-offs

| Riesgo | Mitigación |
|---|---|
| Las pruebas actuales hacen clic en los iconos de la fila. | Actualizar los recorridos para abrir el detalle primero. Los nombres accesibles de las acciones no cambian. |
| Las pruebas E2E de QA (en las ramas `test/sprint-*`) pueden usar los selectores anteriores. | Avisar a QA con la lista de cambios de selectores en la descripción del PR. |
| La fuente se ve distinta entre pantallas migradas y no migradas. | Es temporal mientras se migran los demás módulos. Se aplica con `.vm-scope`. |
| El panel con foco atrapado puede tener errores de accesibilidad. | Pruebas de Esc, de foco inicial y de devolver el foco al botón «Ver». |

## Migration Plan

- El cambio se despliega solo, sin migraciones ni banderas.
- Si hay que revertirlo, se revierte el PR. No hay datos afectados.

## Open Questions

- ¿El grupo acepta Plus Jakarta Sans en toda la app? Si acepta, se aplica en `:root` en el cambio de la barra lateral.
- ¿Se agrega más adelante al listado el número de mascotas por cliente? Necesita cambiar la API, así que queda fuera de este cambio.
