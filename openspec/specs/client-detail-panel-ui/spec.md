# client-detail-panel-ui Specification

## Purpose

Panel lateral derecho de detalle del cliente (`ClientDetailPanel`) que se abre desde el listado de clientes, mostrando los datos de contacto, las mascotas vinculadas, los datos de baja y las acciones de gestión según permisos y estado.

## Requirements

### Requirement: Abrir el detalle del cliente desde el listado
El listado de clientes SHALL mostrar en cada fila una acción «Ver», con el nombre accesible «Ver detalle de {nombre} {apellido}», que abra un panel lateral con el detalle del cliente. El panel MUST cerrarse con el botón «Cerrar», con la tecla Esc o al pulsar fuera de él, y devolver el foco a la acción que lo abrió.

#### Scenario: Abrir el panel
- **WHEN** el usuario pulsa «Ver» en la fila de «Carlos Pérez»
- **THEN** se abre un panel con el nombre, el estado y la identificación de Carlos Pérez
- **AND** el panel muestra su correo, su teléfono con el código de país y su dirección

#### Scenario: Cerrar el panel con Esc
- **WHEN** el panel está abierto en modo detalle y el usuario presiona Esc
- **THEN** el panel se cierra y el foco vuelve al botón «Ver» de esa fila

### Requirement: Mascotas del cliente en el panel
Al abrir el panel, la pantalla SHALL consultar `GET /api/v1/clients/:clientId/pets` y mostrar el nombre, el código, la especie y la raza de cada mascota. MUST mostrar un estado de carga mientras responde, el mensaje de error si la consulta falla y «Sin mascotas vinculadas» si no hay mascotas.

#### Scenario: Cliente con mascotas
- **WHEN** el usuario abre el detalle de un cliente con dos mascotas
- **THEN** el panel lista las dos mascotas con su nombre, código, especie y raza

#### Scenario: Cliente sin mascotas
- **WHEN** el usuario abre el detalle de un cliente sin mascotas
- **THEN** el panel muestra «Sin mascotas vinculadas»

### Requirement: Datos de la baja en el panel
Si el cliente está `DEACTIVATED`, el panel SHALL mostrar la fecha de la baja, el responsable y el motivo, y MUST NOT mostrar las acciones «Editar», «Inactivar», «Activar» ni «Dar de baja».

#### Scenario: Cliente dado de baja
- **WHEN** el usuario abre el detalle de un cliente dado de baja
- **THEN** el panel muestra la fecha, el responsable y el motivo de la baja
- **AND** no muestra ninguna acción de gestión

### Requirement: Acciones de gestión en el panel
El pie del panel SHALL mostrar «Editar» con `clients:update`, «Inactivar» con `clients:inactivate` si el cliente está `ACTIVE`, «Activar» con `clients:activate` si está `INACTIVE` y «Dar de baja» con `clients:deactivate` si no está `DEACTIVATED`. Después de cada acción exitosa, el panel MUST mostrar los datos y el estado actualizados sin cerrarse, salvo que el cliente deje de cumplir el filtro de estado activo; en ese caso, la lista se recarga y el panel se cierra.

#### Scenario: Recepcionista con un cliente activo
- **WHEN** una Recepcionista abre el detalle de un cliente `ACTIVE`
- **THEN** el pie muestra las acciones que permiten sus permisos, entre ellas «Editar» e «Inactivar», y no muestra «Activar»

#### Scenario: Estado actualizado en el panel
- **WHEN** el usuario inactiva al cliente desde el panel con el filtro «Todos»
- **THEN** el panel sigue abierto y muestra el estado «Inactivo»
- **AND** la fila de la tabla también muestra «Inactivo»
