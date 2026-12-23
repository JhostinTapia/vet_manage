## Why

Hoy cada procedimiento del catálogo se publica solo como un servicio de la agenda:
- Al registrar «Castración» de tipo Cirugía se crea el servicio «Castración (Cirugía)» con una tarifa por sucursal igual al precio base. Además, cada vez que se listan las sucursales se crean los que falten.
- El selector «Servicio» de la cita muestra un servicio por cada procedimiento. Con 50 procedimientos, son 50 opciones junto a los servicios propios de la agenda.
- Un servicio creado desde la pantalla de Agenda no se puede enlazar con un procedimiento, así que se duplican nombres y precios.
- La relación (`Servicio.procedureId`) no está en el diagrama de clases.

Además, las pantallas de catálogos (especies, razas, tipos y procedimientos) viven en una sola página con pestañas y tablas que no se parecen a las de Clientes y Pacientes.

El servicio es lo que se agenda y se tarifa («Consulta general», «Cirugía»). El procedimiento es lo que se hace dentro de la cita («Castración»). Este cambio los separa y deja una relación simple: cada procedimiento indica, de forma opcional, en qué servicio se agenda. Los datos actuales son de prueba, por lo que no se migran.

## What Changes

- **Se elimina la publicación automática** de servicios y tarifas desde el catálogo, y la sincronización que se ejecutaba al listar sucursales.
- **Relación invertida**: `Procedure.servicioId` (opcional) reemplaza a `Servicio.procedureId`. Un servicio agrupa muchos procedimientos.
- **Registro de procedimiento**: nuevo campo opcional «Se agenda como» con los servicios activos de la agenda. Sin servicio, el procedimiento solo se registra dentro de una atención.
- **Listado de procedimientos** (`GET /procedures`): cada fila incluye su servicio (`id`, `nombre`, `duracionMaximaMin`) y acepta el filtro `servicioId`.
- **Servicios disponibles** (`GET /procedures/agenda-services`): lista de solo lectura de los servicios activos, con el permiso `procedures:read`, para el desplegable del formulario.
- **Inactivar un procedimiento** deja de sincronizar servicios y de buscar citas futuras por el servicio enlazado. Solo cambia el estado del procedimiento.
- **Pantalla de Procedimientos** según el prototipo aprobado:
  - Página y entrada de menú propias, separadas de Especies y razas.
  - Tabla con la columna «Se agenda como», filtros por tipo y estado, y panel de detalle con el servicio.
  - Panel de tipos con alta e inactivación, sin tabla aparte.
  - Modal de nuevo procedimiento por secciones (datos generales, agenda, precio, preparación e insumos), con la creación de un tipo desde el propio desplegable.
- **Pantalla de Especies y razas** según el prototipo aprobado:
  - Página propia con las pestañas «Especies» y «Razas» (con su conteo) dentro de una tarjeta, con la tabla y el panel de detalle del estilo de Clientes y Pacientes.
  - Búsqueda, filtro por especie (en Razas) y filtro de estado «Todos · Activos · Inactivos».
  - Panel lateral con los datos, las razas de la especie y «+ Nueva raza de {especie}», más «Editar datos» e «Inactivar» o «Activar» con confirmación.
  - «Nueva especie» y «Nueva raza» en un diálogo corto.
  - No cambian los endpoints, permisos, validaciones ni mensajes.
- **Rutas y menú**: `/catalogs/species` (Especies y razas) y `/catalogs/procedures` (Procedimientos); `/catalogs` redirige a la primera a la que el usuario tenga acceso. Desaparece la página con cuatro pestañas.
- **Documentación**: el diagrama de clases agrega Servicio y la relación; HU-39 y HU-40 reflejan el campo nuevo y el alcance del bloqueo.

## Capabilities

### New Capabilities
- `procedure-agenda-service`: relación opcional entre un procedimiento y el servicio de la agenda en el que se agenda, sin publicación automática.
- `procedure-catalog-page-ui`: página de Procedimientos y panel de tipos con el formulario por secciones.
- `species-breed-catalog-page-ui`: página de Especies y razas con pestañas, tablas, panel de detalle y diálogos de alta.

### Modified Capabilities
- `species-status-ui`, `species-update-ui` y `breed-update-ui`: las acciones «Editar» e «Inactivar»/«Activar» pasan de la fila de la tabla al panel de detalle, con las mismas reglas de permiso, confirmación y mensajes.
- Los cambios anteriores del catálogo de procedimientos no están sincronizados en `openspec/specs`, por lo que no hay nada que modificar allí.

## Impact

- **Actor**: Administrador y Técnico Veterinario. El Veterinario consulta.
- **HU relacionadas**: HU-13 a HU-20 (especies y razas) y HU-37 a HU-40 (procedimientos). Se conservan todos sus criterios.
- **Comportamiento que cambia en HU-40**:
  - El bloqueo de citas con un procedimiento inactivo (escenario 2) y el impedimento de inactivar con citas futuras (escenario 4) se apoyaban en el servicio enlazado.
  - La cita no guarda hoy qué procedimiento se hará, por lo que ambas reglas pasan a aplicarse cuando exista `ProcedimientoClinico` «programadoEn» `Cita` (HU-41). Mientras tanto, solo se bloquea elegir el procedimiento inactivo en el catálogo.
- **Backend del Módulo 1**: `procedures/` (esquema, DTO, servicios, repositorio y controlador), el seed y la eliminación de `procedure-agenda-publisher`.
- **Ajustes mínimos en archivos de otros módulos** (se avisan antes y se hacen en el mismo PR):
  - Módulo 2: `prisma/schema/agendamiento.prisma` (quita `procedureId`), `list-branches.service.ts`, `branch.repository.ts` y `appointments.repository.ts` (dejan de leer `servicio.procedure`).
  - Módulo 3: `inventory/services/clinical-uses.service.ts` filtra los actos clínicos por `servicio.procedureId` y lee `servicio.procedure.name`.
  - Compartido: `common/layouts/app-shell.tsx` y `app/router.tsx`, por la entrada de menú y la ruta nuevas.
- **No se toca** la página de citas ni el selector de procedimiento al agendar: lo decide el Módulo 2.
- **Fuera de este cambio**: cobro y comprobantes, descuento de stock, HU-41, HU-43/44 y el selector de procedimiento en la cita.
- **Frontend de especies y razas**: `modules/pets/pages/species-page.tsx` y `breeds-page.tsx` (con sus pruebas y CSS) se reemplazan por una página en `modules/catalogs/`; los servicios `speciesApi` y `breedApi` y los tipos no cambian. El conteo de razas por especie se calcula con la lista de razas, sin cambios de backend.
- **Pruebas**: backend (registro, validación del servicio, listado, estado) y frontend (páginas, formularios y rutas).
