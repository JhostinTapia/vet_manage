# species-breed-catalog-page-ui Specification

## Purpose

Define la interfaz de la página de Especies y razas (`/catalogs/species`) con pestañas dentro de una tarjeta, filtros, paneles laterales de detalle y diálogos de alta y edición.

## Requirements

### Requirement: Página de Especies y razas
El sistema SHALL mostrar en `/catalogs/species` una tarjeta con las pestañas «Especies» y «Razas», cada una con su conteo, para usuarios con `species:read` o `breeds:read`; cada pestaña MUST mostrarse solo con su permiso de consulta. La entrada «Especies y razas» del menú lateral MUST llevar a esta página y estar separada de «Procedimientos». `/catalogs` SHALL redirigir a la primera página a la que el usuario tenga acceso.

#### Scenario: Usuario con ambos permisos
- **WHEN** un usuario con `species:read` y `breeds:read` abre «Especies y razas»
- **THEN** ve las pestañas «Especies» y «Razas» con el número de registros de cada una

#### Scenario: Usuario solo con consulta de especies
- **WHEN** un usuario con `species:read` y sin `breeds:read` abre la página
- **THEN** ve únicamente la pestaña «Especies»

#### Scenario: Redirección desde /catalogs
- **WHEN** un usuario con solo `procedures:read` abre `/catalogs`
- **THEN** el sistema lo lleva a `/catalogs/procedures`

### Requirement: Tablas con búsqueda y filtros
Cada pestaña SHALL mostrar una tabla con búsqueda y el filtro de estado «Todos · Activos · Inactivos» con sus conteos; la pestaña «Razas» MUST agregar un filtro por especie. La tabla de especies MUST mostrar nombre con el número de razas, descripción, fecha de actualización, estado y «Ver»; la de razas, nombre, especie, descripción, fecha de actualización, estado y «Ver». Sin coincidencias, MUST mostrar «No se encontraron … con el criterio ingresado» y «Limpiar filtros».

#### Scenario: Filtrar razas por especie
- **WHEN** el usuario elige «Perro» en el filtro de especie de la pestaña «Razas»
- **THEN** la tabla muestra solo las razas de «Perro»

#### Scenario: Sin coincidencias
- **WHEN** la búsqueda no coincide con ninguna especie
- **THEN** se muestra el estado vacío con «Limpiar filtros», que restablece búsqueda y filtros

### Requirement: Panel de detalle de especie
Al abrir una especie, el sistema SHALL mostrar un panel con su nombre, estado, descripción y la lista de sus razas, y la acción «+ Nueva raza de {especie}» para usuarios con `breeds:create`. En el pie, «Editar datos» MUST mostrarse solo con `species:update`, e «Inactivar» (si está activa) o «Activar» (si está inactiva) solo con `species:change-status`.

#### Scenario: Agregar una raza desde la especie
- **WHEN** el usuario pulsa «+ Nueva raza de Perro» en el panel
- **THEN** se abre el alta de raza con «Perro» ya elegida

#### Scenario: Acciones sin permiso
- **WHEN** un usuario sin `species:update` ni `species:change-status` abre una especie
- **THEN** el panel no muestra «Editar datos», «Inactivar» ni «Activar»

### Requirement: Panel de detalle de raza
Al abrir una raza, el sistema SHALL mostrar un panel con su nombre, especie, estado y descripción, y en el pie «Editar datos» solo con `breeds:update` e «Inactivar» o «Activar» solo con `breeds:change-status`.

#### Scenario: Inactivar una raza
- **WHEN** un usuario con `breeds:change-status` pulsa «Inactivar» y confirma
- **THEN** la raza queda inactiva y aparece «Raza inactivada correctamente»

### Requirement: Alta de especie y de raza
«Nueva especie» y «Nueva raza» SHALL abrir un diálogo corto con las mismas validaciones y mensajes de HU-13 y HU-17, y mostrar «Especie registrada exitosamente» o «Raza registrada exitosamente» al guardar. El botón principal de la página MUST cambiar según la pestaña activa y mostrarse solo con `species:create` o `breeds:create`.

#### Scenario: Registrar una especie
- **WHEN** el usuario con `species:create` completa el nombre y pulsa guardar
- **THEN** la especie aparece en la tabla y se muestra «Especie registrada exitosamente»

#### Scenario: Nombre obligatorio
- **WHEN** el usuario guarda sin nombre
- **THEN** el diálogo sigue abierto y muestra el mensaje de nombre obligatorio vigente
