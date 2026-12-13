# Matriz de roles y permisos – Módulo 1

Qué puede hacer cada rol en el Módulo 1 – Historial Clínico y en la parte de autenticación. Se basa en la matriz actualizada de roles y permisos, detallada por función y con la HU de cada una (las funciones sin HU asignada se indican con `—`).

- ✅ el rol puede realizar la función.
- — el rol no tiene acceso.
- Un usuario puede tener varios roles. Sus permisos son la suma de los permisos de cada rol (por ejemplo, Gerente + Administrador).
- El Administrador puede cambiar estos permisos desde el sistema (HU-56). Esta matriz es la configuración inicial.

## Parte 1. Funciones generales (todos los usuarios)

Las puede usar cualquier persona con cuenta, sin importar su rol.

| Función              | HU    | Administrador | Gerente | Veterinario | Técnico Veterinario | Recepcionista | Cajero | Bodeguero | Cliente |
| -------------------- | ----- | :-----------: | :-----: | :---------: | :-----------------: | :-----------: | :----: | :-------: | :-----: |
| Iniciar sesión       | HU-57 |      ✅       |   ✅    |     ✅      |         ✅          |      ✅       |   ✅   |    ✅     |   ✅    |
| Recuperar contraseña | HU-58 |      ✅       |   ✅    |     ✅      |         ✅          |      ✅       |   ✅   |    ✅     |   ✅    |
| Cambiar contraseña   | HU-59 |      ✅       |   ✅    |     ✅      |         ✅          |      ✅       |   ✅   |    ✅     |   ✅    |

## Parte 2. Módulo 1 – Historial Clínico

Funciones que dependen del rol.

### 2.1 Usuarios, permisos y auditoría

| Función                        | HU    | Administrador | Gerente | Veterinario | Técnico Veterinario | Recepcionista | Cajero | Bodeguero |
| ------------------------------ | ----- | :-----------: | :-----: | :---------: | :-----------------: | :-----------: | :----: | :-------: |
| Registrar usuario              | HU-51 |      ✅       |    —    |      —      |          —          |       —       |   —    |     —     |
| Consultar usuarios             | HU-52 |      ✅       |    —    |      —      |          —          |       —       |   —    |     —     |
| Actualizar datos de usuario    | HU-53 |      ✅       |    —    |      —      |          —          |       —       |   —    |     —     |
| Asignar y quitar roles         | HU-54 |      ✅       |    —    |      —      |          —          |       —       |   —    |     —     |
| Activar e inactivar cuenta     | HU-55 |      ✅       |    —    |      —      |          —          |       —       |   —    |     —     |
| Gestionar permisos por rol     | HU-56 |      ✅       |    —    |      —      |          —          |       —       |   —    |     —     |
| Consultar y exportar auditoría | HU-60 |      ✅       |    —    |      —      |          —          |       —       |   —    |     —     |
| Dar de baja usuario            | HU-61 |      ✅       |    —    |      —      |          —          |       —       |   —    |     —     |

### 2.2 Clientes

| Función             | HU    | Administrador | Gerente | Veterinario | Técnico Veterinario | Recepcionista | Cajero | Bodeguero |
| ------------------- | ----- | :-----------: | :-----: | :---------: | :-----------------: | :-----------: | :----: | :-------: |
| Registrar cliente   | HU-01 |       —       |   ✅    |     ✅      |          —          |      ✅       |   —    |     —     |
| Actualizar cliente  | HU-02 |       —       |   ✅    |     ✅      |          —          |      ✅       |   —    |     —     |
| Inactivar cliente   | HU-04 |       —       |   ✅    |     ✅      |          —          |      ✅       |   —    |     —     |
| Activar cliente     | HU-05 |       —       |   ✅    |     ✅      |          —          |      ✅       |   —    |     —     |
| Consultar clientes  | HU-06 |       —       |   ✅    |     ✅      |         ✅          |      ✅       |   —    |     —     |
| Dar de baja cliente | HU-03 |       —       |   ✅    |     ✅      |          —          |       —       |   —    |     —     |

### 2.3 Pacientes

| Función              | HU    | Administrador | Gerente | Veterinario | Técnico Veterinario | Recepcionista | Cajero | Bodeguero |
| -------------------- | ----- | :-----------: | :-----: | :---------: | :-----------------: | :-----------: | :----: | :-------: |
| Registrar paciente   | HU-07 |       —       |   ✅    |      —      |          —          |      ✅       |   —    |     —     |
| Actualizar paciente  | HU-08 |       —       |   ✅    |     ✅      |          —          |      ✅       |   —    |     —     |
| Inactivar paciente   | HU-10 |       —       |   ✅    |     ✅      |          —          |      ✅       |   —    |     —     |
| Activar paciente     | HU-11 |       —       |   ✅    |      —      |          —          |      ✅       |   —    |     —     |
| Consultar pacientes  | HU-12 |       —       |   ✅    |     ✅      |         ✅          |      ✅       |   —    |     —     |
| Dar de baja paciente | HU-09 |       —       |   ✅    |      —      |          —          |       —       |   —    |     —     |

### 2.4 Especies y razas

| Función                     | HU    | Administrador | Gerente | Veterinario | Técnico Veterinario | Recepcionista | Cajero | Bodeguero |
| --------------------------- | ----- | :-----------: | :-----: | :---------: | :-----------------: | :-----------: | :----: | :-------: |
| Registrar especie           | HU-13 |       —       |    —    |     ✅      |          —          |       —       |   —    |     —     |
| Actualizar especie          | HU-14 |       —       |    —    |     ✅      |          —          |       —       |   —    |     —     |
| Activar e inactivar especie | HU-15 |       —       |    —    |     ✅      |          —          |       —       |   —    |     —     |
| Consultar especies          | HU-16 |       —       |   ✅    |     ✅      |         ✅          |      ✅       |   —    |     —     |
| Registrar raza              | HU-17 |       —       |    —    |     ✅      |          —          |       —       |   —    |     —     |
| Actualizar raza             | HU-18 |       —       |    —    |     ✅      |          —          |       —       |   —    |     —     |
| Activar e inactivar raza    | HU-19 |       —       |    —    |     ✅      |          —          |       —       |   —    |     —     |
| Consultar razas             | HU-20 |       —       |   ✅    |     ✅      |         ✅          |      ✅       |   —    |     —     |

### 2.5 Historia y atención clínica

| Función                                   | HU    | Administrador | Gerente | Veterinario | Técnico Veterinario | Recepcionista | Cajero | Bodeguero |
| ----------------------------------------- | ----- | :-----------: | :-----: | :---------: | :-----------------: | :-----------: | :----: | :-------: |
| Registrar historia clínica (antecedentes) | HU-29 |       —       |    —    |     ✅      |          —          |       —       |   —    |     —     |
| Registrar atención clínica                | HU-30 |       —       |    —    |     ✅      |          —          |       —       |   —    |     —     |
| Registrar diagnóstico                     | HU-31 |       —       |    —    |     ✅      |          —          |       —       |   —    |     —     |
| Corregir atención clínica                 | HU-32 |       —       |    —    |     ✅      |          —          |       —       |   —    |     —     |
| Ver historial clínico                     | HU-33 |       —       |    —    |     ✅      |         ✅          |       —       |   —    |     —     |

### 2.6 Recetas médicas

| Función                   | HU    | Administrador | Gerente | Veterinario | Técnico Veterinario | Recepcionista | Cajero | Bodeguero |
| ------------------------- | ----- | :-----------: | :-----: | :---------: | :-----------------: | :-----------: | :----: | :-------: |
| Registrar y editar receta | HU-34 |       —       |    —    |     ✅      |          —          |       —       |   —    |     —     |
| Consultar recetas         | HU-35 |       —       |    —    |     ✅      |         ✅          |       —       |   —    |     —     |
| Generar receta en PDF     | HU-36 |       —       |    —    |     ✅      |         ✅          |       —       |   —    |     —     |

### 2.7 Vacunación y desparasitación

| Función                             | HU    | Administrador | Gerente | Veterinario | Técnico Veterinario | Recepcionista | Cajero | Bodeguero |
| ----------------------------------- | ----- | :-----------: | :-----: | :---------: | :-----------------: | :-----------: | :----: | :-------: |
| Registrar vacunación                | HU-21 |       —       |    —    |     ✅      |         ✅          |       —       |   —    |     —     |
| Editar vacunación                   | HU-22 |       —       |    —    |     ✅      |         ✅          |       —       |   —    |     —     |
| Consultar vacunaciones              | HU-23 |       —       |    —    |     ✅      |         ✅          |       —       |   —    |     —     |
| Activar e inactivar vacunación      | —     |       —       |    —    |     ✅      |         ✅          |       —       |   —    |     —     |
| Anular vacunación                   | HU-24 |       —       |    —    |     ✅      |          —          |       —       |   —    |     —     |
| Registrar desparasitación           | HU-25 |       —       |    —    |     ✅      |         ✅          |       —       |   —    |     —     |
| Editar desparasitación              | HU-26 |       —       |    —    |     ✅      |         ✅          |       —       |   —    |     —     |
| Consultar desparasitaciones         | HU-27 |       —       |    —    |     ✅      |         ✅          |       —       |   —    |     —     |
| Activar e inactivar desparasitación | —     |       —       |    —    |     ✅      |         ✅          |       —       |   —    |     —     |
| Anular desparasitación              | HU-28 |       —       |    —    |     ✅      |          —          |       —       |   —    |     —     |

### 2.8 Tipos de procedimiento clínico

| Función                             | HU    | Administrador | Gerente | Veterinario | Técnico Veterinario | Recepcionista | Cajero | Bodeguero |
| ----------------------------------- | ----- | :-----------: | :-----: | :---------: | :-----------------: | :-----------: | :----: | :-------: |
| Registrar tipo de procedimiento     | HU-37 |       —       |   ✅    |     ✅      |          —          |       —       |   —    |     —     |
| Actualizar tipo de procedimiento    | —     |       —       |   ✅    |     ✅      |          —          |       —       |   —    |     —     |
| Consultar tipos de procedimiento    | —     |       —       |   ✅    |     ✅      |         ✅          |       —       |   —    |     —     |
| Inactivar tipo de procedimiento     | HU-38 |       —       |   ✅    |     ✅      |          —          |       —       |   —    |     —     |
| Activar tipo de procedimiento       | —     |       —       |   ✅    |     ✅      |          —          |       —       |   —    |     —     |
| Dar de baja tipo de procedimiento   | —     |       —       |   ✅    |     ✅      |          —          |       —       |   —    |     —     |

### 2.9 Procedimientos clínicos

| Función                                        | HU    | Administrador | Gerente | Veterinario | Técnico Veterinario | Recepcionista | Cajero | Bodeguero |
| ---------------------------------------------- | ----- | :-----------: | :-----: | :---------: | :-----------------: | :-----------: | :----: | :-------: |
| Registrar procedimiento del catálogo           | HU-39 |       —       |   ✅    |      —      |          —          |       —       |   —    |     —     |
| Actualizar procedimiento del catálogo          | —     |       —       |   ✅    |      —      |          —          |       —       |   —    |     —     |
| Activar e inactivar procedimiento del catálogo | —     |       —       |   ✅    |      —      |          —          |       —       |   —    |     —     |
| Consultar procedimientos del catálogo          | —     |       —       |   ✅    |      —      |         ✅          |       —       |   —    |     —     |
| Dar de baja procedimiento del catálogo         | HU-40 |       —       |   ✅    |      —      |          —          |       —       |   —    |     —     |
| Registrar informe del procedimiento            | HU-41 |       —       |    —    |     ✅      |         ✅          |       —       |   —    |     —     |
| Corregir informe del procedimiento             | HU-42 |       —       |    —    |     ✅      |          —          |       —       |   —    |     —     |

### 2.10 Insumos utilizados

| Función                               | HU    | Administrador | Gerente | Veterinario | Técnico Veterinario | Recepcionista | Cajero | Bodeguero |
| ------------------------------------- | ----- | :-----------: | :-----: | :---------: | :-----------------: | :-----------: | :----: | :-------: |
| Registrar insumos utilizados          | HU-43 |       —       |    —    |     ✅      |         ✅          |       —       |   —    |     —     |
| Consultar insumos utilizados          | —     |       —       |    —    |     ✅      |         ✅          |       —       |   —    |     —     |
| Retirar insumo del listado (corregir) | HU-44 |       —       |    —    |     ✅      |          —          |       —       |   —    |     —     |

### 2.11 Archivos clínicos

| Función                            | HU           | Administrador | Gerente | Veterinario | Técnico Veterinario | Recepcionista | Cajero | Bodeguero |
| ---------------------------------- | ------------ | :-----------: | :-----: | :---------: | :-----------------: | :-----------: | :----: | :-------: |
| Adjuntar archivo                   | HU-45        |       —       |    —    |     ✅      |         ✅          |       —       |   —    |     —     |
| Consultar listado de archivos      | HU-46        |       —       |    —    |     ✅      |         ✅          |       —       |   —    |     —     |
| Visualizar PDF o imagen            | HU-35 (dup.) |       —       |    —    |     ✅      |         ✅          |       —       |   —    |     —     |
| Visualizar imágenes DICOM          | HU-47        |       —       |    —    |     ✅      |         ✅          |       —       |   —    |     —     |
| Descargar archivo                  | HU-48        |       —       |    —    |     ✅      |         ✅          |       —       |   —    |     —     |
| Actualizar información del archivo | HU-49        |       —       |    —    |     ✅      |         ✅          |       —       |   —    |     —     |
| Activar e inactivar archivo        | —            |       —       |    —    |     ✅      |         ✅          |       —       |   —    |     —     |
| Dar de baja / retirar archivo      | HU-50        |       —       |    —    |     ✅      |         ✅          |       —       |   —    |     —     |

## Observaciones

- **Cajero y Bodeguero** no tienen funciones en el Módulo 1. Solo usan las funciones generales; sus permisos están en el Módulo 3.
- **Cliente** solo accede a las funciones generales de su cuenta propia (iniciar sesión, recuperar y cambiar contraseña) y no tiene acceso a las funciones internas del Módulo 1.
- **Auditoría:** el Administrador solo la consulta y la exporta. Nadie puede modificar ni eliminar sus registros.
- **Vacunación y desparasitación:** tanto el Veterinario como el Técnico Veterinario gestionan registros (incluyendo activar e inactivar), pero solo el Veterinario puede anularlos.
- **Procedimientos clínicos:** el Gerente gestiona y da de baja el catálogo; el Veterinario registra y corrige informes; el Técnico Veterinario consulta el catálogo y registra informes sin corregirlos.
- **Insumos utilizados:** el Técnico Veterinario registra y consulta insumos, pero solo el Veterinario los retira/corrige.
- **Funciones sin HU (`—`):** se incluyeron para mantener consistencia con la notación de *Gestionar* y *Ver* de la matriz actualizada (activar/inactivar vacunación, desparasitación y archivos; actualizar, activar y dar de baja tipos de procedimiento; actualizar, activar/inactivar y consultar procedimientos del catálogo; y consultar insumos utilizados).
