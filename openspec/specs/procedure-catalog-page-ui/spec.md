# procedure-catalog-page-ui Specification

## Purpose

Define la interfaz de la página propia de Procedimientos clínicos (`/catalogs/procedures`), el panel lateral de detalle, el panel lateral de tipos y el modal de registro por secciones.

## Requirements

### Requirement: Página propia de Procedimientos
El sistema SHALL mostrar el catálogo en `/catalogs/procedures`, con la entrada «Procedimientos» en el menú lateral separada de «Especies y razas», para usuarios con `procedures:read`. La tabla MUST mostrar procedimiento con su tipo, «Se agenda como», precio base, hospitalización, cantidad de insumos y estado, con búsqueda y filtros por tipo y estado.

#### Scenario: Procedimiento sin servicio
- **WHEN** un procedimiento no tiene servicio
- **THEN** la columna «Se agenda como» muestra «Solo en atención» en gris

#### Scenario: Sin coincidencias
- **WHEN** los filtros no coinciden con ningún procedimiento
- **THEN** la tabla muestra «No se encontraron procedimientos con el criterio ingresado» y «Limpiar filtros»

### Requirement: Detalle del procedimiento
Al abrir una fila, el sistema SHALL mostrar un panel con el precio base, la hospitalización, el servicio de agenda con su duración máxima, los prerrequisitos, la descripción y los insumos indispensables con su cantidad, y la acción «Inactivar» o «Activar» con confirmación.

#### Scenario: Procedimiento con servicio
- **WHEN** el usuario abre «Esterilización canina», que se agenda como «Cirugía»
- **THEN** el panel muestra «Cirugía» y «Hasta 120 min»

### Requirement: Formulario de nuevo procedimiento
El botón «Nuevo procedimiento» SHALL abrir un modal con las secciones Datos generales (tipo, nombre y descripción), Agenda («Se agenda como»), Precio, Preparación (prerrequisitos y hospitalización) e Insumos indispensables, y un pie con el resumen y los botones «Cancelar» y «Guardar procedimiento». Las validaciones y los mensajes MUST ser los de HU-39.

#### Scenario: Elegir servicio
- **WHEN** el usuario abre «Se agenda como»
- **THEN** ve «No se agenda aparte» y los servicios activos con su duración máxima, y al elegir uno el resumen muestra «Agenda: {servicio}»

#### Scenario: Guardar con datos válidos
- **WHEN** completa tipo, nombre y precio y pulsa «Guardar procedimiento»
- **THEN** el modal se cierra, la tabla muestra el procedimiento y aparece «Procedimiento registrado exitosamente»

#### Scenario: Campos obligatorios
- **WHEN** pulsa «Guardar procedimiento» sin nombre, tipo ni precio
- **THEN** el modal sigue abierto y muestra «El nombre es obligatorio», «Selecciona un tipo de procedimiento» e «Ingresa un precio válido (máximo 10,000.00)»

### Requirement: Insumos desde el inventario
La sección de insumos SHALL buscar productos del inventario por nombre o código, mostrar su existencia (con «Sin stock» cuando sea cero), permitir ajustar la cantidad y quitar el insumo, y no repetir un producto ya agregado.

#### Scenario: Buscar y agregar
- **WHEN** el usuario escribe «jeringa» y elige «Jeringa 3 ml»
- **THEN** el insumo aparece en la lista con cantidad 1 y ya no se ofrece en la búsqueda

### Requirement: Tipos de procedimiento sin tabla aparte
El botón «Tipos» SHALL abrir un panel lateral con la lista de tipos, el número de procedimientos de cada uno, su estado, «Inactivar» o «Activar» con confirmación, y «+ Nuevo tipo». El desplegable de tipo del formulario MUST mostrar solo los tipos activos, con búsqueda, y ofrecer «Crear tipo «{texto}»» que lo registra y lo elige sin salir del formulario.

#### Scenario: Crear un tipo desde el formulario
- **WHEN** el usuario escribe «Odontología» en la búsqueda de tipos y elige «Crear tipo «Odontología»»
- **THEN** el tipo se registra, queda elegido en el formulario y aparece «Tipo de procedimiento registrado exitosamente»

#### Scenario: Tipo repetido
- **WHEN** el usuario intenta crear un tipo con un nombre que ya existe
- **THEN** se muestra «Ya existe un tipo de procedimiento con ese nombre»
