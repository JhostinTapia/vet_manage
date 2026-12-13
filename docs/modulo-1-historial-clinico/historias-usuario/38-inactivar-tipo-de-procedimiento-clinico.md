# Historia de Usuario: HU-38

| Campo | Valor |
| :--- | :--- |
| **Número** | HU-38 |
| **Actor** | Administrador / Técnico Veterinario |
| **Nombre historia** | Inactivar Tipo de Procedimiento Clínico. |
| **Requerimientos vinculados** | RF-41 |
| **Módulo Responsable** | Módulo 1 (Historial Clínico). |

---

## Descripción

**Como** Administrador / Técnico Veterinario **quiero** inactivar un Tipo de Procedimiento Clínico que ya no se utilice, **para** impedir su selección en nuevos registros de Procedimientos Clínicos garantizando la conservación del historial clínico previo.

---

## Criterios de aceptación (Formato Gherkin)

### Escenario: Inactivación exitosa de un tipo de procedimiento
*   **Dado que** el Administrador o Técnico Veterinario se encuentra en el módulo de gestión de Tipos de Procedimientos,
*   **Cuando** selecciona la opción "Inactivar" sobre un Tipo de Procedimiento activo y confirma la acción,
*   **Entonces** el sistema cambia su estado a "Inactivo" y muestra un mensaje de confirmación de la inactivación.

### Escenario: Restricción en formularios de nuevos registros
*   **Dado que** un Tipo de Procedimiento se encuentra en estado "Inactivo",
*   **Cuando** un Administrador o Técnico Veterinario intenta crear un nuevo procedimiento en el catálogo
*   **Entonces** los Tipos de Procedimientos en estado "Inactivo" no aparecen disponibles dentro del listado desplegable de selección.

### Escenario: Conservación del historial clínico previo
*   **Dado que** existen Procedimientos asociados a un Tipo de Procedimiento que fue inactivado,
*   **Cuando** se consulta la historia clínica o reportes de una mascota,
*   **Entonces** el sistema muestra intacto el Tipo de Procedimiento asignado en su momento, sin alterar ni eliminar la información registrada.

### Escenario: Reactivación de un tipo de procedimiento inactivo
*   **Dado que** un Tipo de Procedimiento tiene estado "Inactivo",
*   **Cuando** el Administrador o Técnico Veterinario selecciona la opción "Activar",
*   **Entonces** el sistema actualiza su estado a "Activo" y vuelve a poner la categoría disponible para su selección en nuevos formularios de creación de Procedimientos.

### Escenario: Prevención de inactivación para un tipo de procedimiento previamente inactivo
*   **Dado que** un Tipo de Procedimiento Clínico ya se encuentra en estado "Inactivo",
*   **Cuando** el Administrador o Técnico Veterinario intenta ejecutar la opción "Inactivar" sobre dicho registro,
*   **Entonces** el sistema no permite procesar la solicitud, manteniendo la opción deshabilitada o mostrando una alerta indicando que la categoría ya está inactivada.
