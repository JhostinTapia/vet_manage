## MODIFIED Requirements

### Requirement: Vista de consulta de pacientes en `/pets`
El frontend SHALL reemplazar en `/pets` los textos «El listado de pacientes estará disponible próximamente» y «Desde aquí se podrán consultar los pacientes registrados» por una vista con buscador y tabla, conservando el botón «Nuevo paciente» de HU-07. La tabla SHALL mostrar código, nombre, especie, cliente asociado, estado y una columna `Acciones`. La columna `Acciones` SHALL incluir el acceso `Historial Clínico` para pacientes en estado `ACTIVE`; pacientes `INACTIVE` o `DEACTIVATED` no SHALL habilitar el registro inicial de HU-29 desde ese acceso.

#### Scenario: Vista inicial
- **WHEN** un usuario con `pets:read` abre `/pets`
- **THEN** el texto de «próximamente» ya no se muestra
- **AND** la tabla muestra los primeros 20 pacientes ordenados por nombre y código con su estado y columna `Acciones`

#### Scenario: Navegación de páginas
- **WHEN** el usuario selecciona la página siguiente
- **THEN** la tabla muestra la siguiente página de pacientes
- **AND** el término de búsqueda permanece aplicado

#### Scenario: Usuario sin permiso
- **WHEN** un usuario sin `pets:read` intenta abrir `/pets`
- **THEN** el guard `RequirePermission` existente muestra «No tiene permisos para realizar esta acción»
- **AND** la tabla de pacientes no se renderiza

#### Scenario: Acceso a historial clínico desde paciente activo
- **WHEN** el usuario con permisos necesarios selecciona `Historial Clínico` en un paciente `ACTIVE`
- **THEN** se abre el componente de historial clínico del paciente seleccionado
- **AND** la búsqueda, página y resultados de la tabla se conservan al cerrar el componente

#### Scenario: Paciente no activo sin registro inicial
- **WHEN** un paciente está `INACTIVE` o `DEACTIVATED`
- **THEN** la UI no ofrece iniciar el registro de historia clínica HU-29 para ese paciente
