## Context

- **Referencia**: prototipo aprobado «Procedimientos y tipos», con la base visual `common/ui/`.
- **Hoy**:
  - `ProcedureAgendaPublisher` (`procedures/services/`) crea un `Servicio` «Nombre (Tipo)» con una `Tarifa` por sucursal activa, copia el precio base, sincroniza el estado y adopta servicios con el mismo nombre. Se llama al registrar y desde `ListBranchesService.listServices()`.
  - `ChangeProcedureStatusService` busca los servicios enlazados y rechaza inactivar si tienen citas futuras.
  - `appointments.repository.ts` rechaza la cita si el procedimiento enlazado está inactivo. `branch.repository.ts` oculta esos servicios del selector.
  - `clinical-uses.service.ts` (Módulo 3) considera acto clínico a la cita cuyo servicio tiene `procedureId`.
- **Frontend**: `/catalogs` muestra cuatro pestañas en `CatalogsPage`. Especies y razas son páginas de `modules/pets/pages/` (534 y 532 líneas) con tabla, modales y confirmaciones propios; tipos y procedimientos son tablas con diálogos separados.
- **Datos**: los registros actuales son de prueba. Se reinicia la base.

## Goals / Non-Goals

**Goals:**
- Que registrar procedimientos no cree servicios ni tarifas ni cambie el selector de citas.
- Un solo dueño por dato: el Módulo 2 es dueño del servicio y su tarifa; el Módulo 1, del procedimiento y su precio base.
- Una relación opcional, visible en el catálogo y alineada con el diagrama.
- Que Especies y razas y Procedimientos se vean como Clientes y Pacientes (tabla, filtros y panel de detalle) y estén en entradas de menú separadas.

**Non-Goals:**
- Calcular o cobrar totales, comprobantes o stock.
- Agregar a la cita el selector de procedimiento (Módulo 2).
- Registrar ejecuciones (`ProcedimientoClinico`, HU-41).

## Decisions

### 1. La relación vive en el procedimiento
- `Procedure.servicioId` es opcional, con `onDelete: SetNull`, e `@@index`. `Servicio` recibe la relación inversa `procedimientos Procedure[]` y pierde `procedureId`.
- Es una asociación muchos a uno. No es composición: el servicio puede desaparecer sin borrar el procedimiento.
- **Alternativa descartada**: la relación en `TipoProcedimiento`. El tipo es una clasificación clínica y el servicio es lo que se agenda; no siempre coinciden (un «Diagnóstico» puede darse dentro de «Consulta» o de «Imagenología»).
- **Alternativa descartada**: mantener la relación uno a uno. Obliga a un servicio por procedimiento.

### 2. Sin publicación ni sincronización
- Se elimina `ProcedureAgendaPublisher`, su módulo y su spec. Quitar `ensureAll()` hace que listar sucursales ya no escriba datos.
- Inactivar un procedimiento no cambia ningún servicio. La disponibilidad en la agenda la controla el estado del servicio, que es del Módulo 2.

### 3. Validación y lectura del servicio
- El registro acepta `servicioId` (UUID opcional). Si viene, el servicio debe existir (404) y estar activo (409). Los mensajes son nuevos y específicos.
- El listado incluye `servicio` y acepta `servicioId`; así el Módulo 2 puede mostrar solo los procedimientos de un servicio.
- `GET /procedures/agenda-services` devuelve los servicios activos (`id`, `nombre`, `duracionMaximaMin`) con `procedures:read`. Evita exigir `services:read` al personal clínico para llenar un desplegable. Es de solo lectura; el Módulo 1 no crea servicios.
- **Alternativa descartada**: reutilizar `GET` de servicios del Módulo 2. Exige `services:read` y ata el formulario a su DTO.

### 4. Reglas de HU-40 que dependen de la cita
- La cita guarda el servicio, no el procedimiento. Sin una referencia cita–procedimiento, el sistema no puede saber qué citas futuras involucran a uno concreto.
- Se retiran el bloqueo por citas futuras y la comprobación en `appointments.repository.ts`. Quedan documentados como pendientes para HU-41, cuando `ProcedimientoClinico` apunte a `Cita` y a `Procedimiento`.
- Se mantiene que un procedimiento inactivo no se puede asignar ni elegir en el catálogo, y que activar exige un tipo activo.

### 5. Ajustes en otros módulos
- **Módulo 3**: `clinicalActWhere` pasa de `servicio.procedureId not null` a `servicio.procedimientos.some` activo, y la descripción deja de leer `servicio.procedure.name`. El comportamiento para la consulta no cambia.
- **Módulo 2**: solo se quitan las lecturas de `servicio.procedure` y la llamada al publicador. No se modifican la página de citas ni sus reglas.
- Se avisa al grupo antes de editar cada archivo y se lista en el PR.

### 6. Frontend: páginas y menú propios
- Rutas `/catalogs/species` y `/catalogs/procedures`, cada una con su entrada en el menú («Especies y razas» y «Procedimientos») y su permiso. `/catalogs` redirige a la primera ruta permitida; así no se rompen enlaces guardados.
- Tocar `app-shell.tsx` y `router.tsx` requiere aviso previo. `catalog-tabs.ts` y `CatalogsPage` se eliminan; los permisos de cada entrada viven en el menú y en la ruta.
- `modules/catalogs/` se reorganiza así:

| Archivo | Responsabilidad |
|---|---|
| `pages/procedures-page.tsx` | Tabla, filtros, panel de detalle y confirmaciones |
| `components/procedure-form-dialog.tsx` | Modal por secciones: datos generales, agenda, precio, preparación e insumos |
| `components/procedure-type-select.tsx` | Desplegable de tipos con búsqueda y creación en línea |
| `components/procedure-service-select.tsx` | Desplegable «Se agenda como» |
| `components/procedure-types-panel.tsx` | Panel lateral de tipos |
| `procedures.service.ts` | Agrega `servicio` al tipo y `listAgendaServices` |
| `pages/species-breeds-page.tsx` | Pestañas Especies y Razas, barra de herramientas, tablas, pie y estado vacío |
| `components/species-detail-panel.tsx` | Panel con los datos de la especie, sus razas y las acciones |
| `components/breed-detail-panel.tsx` | Panel con los datos de la raza y las acciones |
| `components/species-form-dialog.tsx` | Alta y edición de especie |
| `components/breed-form-dialog.tsx` | Alta y edición de raza, con la especie elegida |

- Se conservan los mensajes, validaciones y permisos actuales.
- La pestaña de tipos desaparece; los tipos se gestionan desde el panel.

### 7. Especies y razas con la base común
- La página nueva usa `common/ui/` (`PageHeader`, `SegmentedTabs`, `SearchInput`, `Avatar`, `StatusTag`, `EmptyState`, `SidePanel` y `ConfirmDialog`), igual que Clientes y Pacientes. Las páginas antiguas de `modules/pets/pages/` y su CSS se eliminan.
- La lógica de datos no cambia: `speciesApi` y `breedApi`, los permisos (`species:*` y `breeds:*`), las validaciones, los mensajes, y el diálogo de confirmación de estado con sus textos.
- **Tabla de especies**: avatar con la ilustración de la especie y «N razas», descripción, actualización, estado y «Ver». El número de razas sale de la lista de razas ya consultada, sin cambios de backend.
- **Tabla de razas**: avatar con iniciales, especie, descripción, actualización, estado y «Ver», con filtro por especie.
- **Panel**: los datos, la lista de razas de la especie con «+ Nueva raza de {especie}» (abre el alta con la especie elegida) y, en el pie, «Editar datos» (con `species:update` o `breeds:update`) e «Inactivar»/«Activar» (con el permiso de estado).
- **Alternativa descartada**: seguir con las páginas actuales y solo cambiar su CSS. El panel de detalle y los filtros exigen reescribir su estructura.

## Risks / Trade-offs

- **Toca archivos del Módulo 2 y 3** → cambios mínimos, avisados y listados en el PR.
- **El bloqueo de HU-40 queda parcial hasta HU-41** → se documenta y se agrega al alcance de HU-41.
- **Sin precio de tarifa en el catálogo**: el precio base es solo del procedimiento; qué se cobra lo decide el Módulo 2.
- **Base reiniciada**: se pierden los datos de prueba, que es lo esperado.
