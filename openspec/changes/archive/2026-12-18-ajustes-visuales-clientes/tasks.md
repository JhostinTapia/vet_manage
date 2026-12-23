## 1. Base visual compartida

- [x] 1.1 Cargar Plus Jakarta Sans en `index.html` y agregar al `@theme` de `styles/index.css` los tokens `--color-vm-*` y la clase `.vm-scope`, sin modificar las clases globales existentes.
- [x] 1.2 Crear `common/ui/ui.css` con los botones `vm-btn` (primario, secundario, peligro y pequeño), los campos `vm-field`, la tarjeta `vm-card` y la tabla `vm-table`.
- [x] 1.3 Crear `PageHeader`, `StatusTag`, `Avatar`, `SearchInput`, `SegmentedTabs` y `EmptyState`, con pruebas de renderizado y accesibilidad (roles, `aria-selected` y envío con Enter).
- [x] 1.4 Crear `SidePanel`, con pruebas de cierre con Esc y con el fondo, foco inicial y devolución del foco al elemento que lo abrió.
- [x] 1.5 Crear `ConfirmDialog` (tonos primario y de peligro, estado de envío y cierre bloqueado mientras envía), con pruebas.

## 2. Listado de clientes

- [x] 2.1 Reemplazar el encabezado por `PageHeader`, con «Registrar cliente» según `clients:create`.
- [x] 2.2 Reemplazar los filtros por `SearchInput` y `SegmentedTabs`, conservando la validación de búsqueda, su mensaje, el reinicio de página y el botón «Limpiar».
- [x] 2.3 Reducir la tabla a Cliente (avatar, nombre y correo), Identificación, Teléfono, Estado y «Ver», y quitar los iconos de acción y la fila desplegable de mascotas.
- [x] 2.4 Estado vacío con `EmptyState` (mismo mensaje y acción «Registrar nuevo cliente»), estados de carga y error, y paginación con el estilo nuevo.
- [x] 2.5 Actualizar `clients-page.test.tsx` para la tabla, los filtros y la paginación.

## 3. Panel de detalle

- [x] 3.1 Crear `ClientDetailPanel` con cabecera, contacto y datos de baja.
- [x] 3.2 Cargar las mascotas al abrir el panel, con estados de carga, error y vacío.
- [x] 3.3 Acciones del pie según el permiso y el estado (Editar, Inactivar, Activar y Dar de baja), con pruebas de cada combinación.
- [x] 3.4 Reflejar en el panel y en la tabla el estado nuevo después de cada acción, y recargar y cerrar el panel si cambia el filtro activo.

## 4. Edición dentro del panel

- [x] 4.1 Extraer `ClientEditForm` de `ClientEditModal`, sin cambiar las reglas de `form-rules.ts`.
- [x] 4.2 Modo edición en `ClientDetailPanel`: «Cancelar» vuelve al detalle sin llamar a la API y «Guardar Cambios» muestra el toast `UPDATED` y los datos nuevos.
- [x] 4.3 Pasar a la edición en el panel las pruebas de `client-edit-modal.test.tsx`: identificación en solo lectura, correo bloqueado, error de la API en el correo y botones deshabilitados mientras se guarda. Eliminar el modal anterior.

## 5. Diálogos de estado y baja

- [x] 5.1 Migrar la confirmación de inactivar y activar a `ConfirmDialog`, conservando `STATUS_ACTIONS` y la transición de estado.
- [x] 5.2 Migrar `ClientDeactivateModal` a `ConfirmDialog` en tono de peligro, conservando el motivo obligatorio y los errores dentro del diálogo.
- [x] 5.3 Actualizar `client-deactivate-modal.test.tsx` y las pruebas de activación e inactivación de `clients-page.test.tsx`.

## 6. Registro de cliente

- [x] 6.1 Reorganizar `client-register-page.tsx` en las secciones Identificación, Datos personales, Contacto y Dirección, con el diseño de dos columnas.
- [x] 6.2 Botones Cédula y RUC con `role="radiogroup"`, que limpian el número al cambiar de tipo.
- [x] 6.3 Reemplazar la tarjeta de roles por la nota de la contraseña temporal al correo, y dejar «Cancelar» y «Guardar cliente» al pie.
- [x] 6.4 Actualizar `client-register-page.test.tsx`: validaciones, cambio de tipo, toast, redirección y error de la API.

## 7. Verificación

- [x] 7.1 Pasar `npm test`, el lint (`make lint`) y el chequeo de tipos del frontend.
- [x] 7.2 Revisión visual en el navegador contra el prototipo, a 1440 px y 1024 px.
- [x] 7.3 Prueba manual con los roles Recepcionista, Veterinario y Administrador: buscar, filtrar, abrir el detalle, editar, inactivar, activar, dar de baja y registrar.
- [x] 7.4 Incluir en la descripción del PR la lista de selectores que cambiaron, para QA.
