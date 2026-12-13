## Why

La HU-29 requiere que el veterinario registre antecedentes y estado actual de una mascota en su primera consulta, pero el sistema no tiene modelo, API ni interfaz de historia clínica. Hoy la lista de pacientes (`/pets`) solo permite consultar la ficha y no ofrece un punto de acceso al historial clínico, lo que impide iniciar el flujo clínico del Módulo 1.

## What Changes

- Agregar el acceso a historial clínico desde la lista de pacientes registrados: nueva columna `Acciones` con botón `Historial Clínico`, visible para pacientes en estado `Activo`, que abre un componente con el mismo diseño base de la ficha de mascota seleccionada.
- Definir el componente de historial clínico como contenedor inicial alineado con HU-33 (referencia estructural) e incluir dentro el botón de acceso a HU-29, respetando la lógica restrictiva de HU-29 y dejando espacio de coexistencia futura con HU-30 (sin implementar HU-30).
- Implementar el registro de historia clínica (HU-29/RF-23): generación automática de número de historia clínica, captura de antecedentes y estado actual (10-150 caracteres), validaciones, persistencia con fecha/hora/usuario, y restricciones de primera consulta/paciente activo.
- Exponer API backend para consultar/crear la historia clínica del paciente con control de acceso por permiso y respuestas en envelope estándar.
- Agregar modelo de datos Prisma para historia clínica y su numeración; **requiere autorización explícita antes de crear/aplicar migraciones o tocar esquema**.

## Capabilities

### New Capabilities
- `clinical-history-registration`: registro de antecedentes y estado actual de la primera consulta (HU-29), incluyendo número autogenerado, validaciones, auditoría de usuario/fecha/hora y reglas de elegibilidad.
- `clinical-history-ui`: acceso desde la lista de pacientes al componente de historial clínico y formulario/botón de HU-29, con diseño consistente con la ficha de paciente y coexistencia futura con HU-30.

### Modified Capabilities
- `patient-query-ui`: la tabla de pacientes incorpora columna `Acciones` y el punto de entrada `Historial Clínico` para pacientes activos, sin romper la consulta/ficha existente.

## Impact

- **Frontend**: `vet-manage-frontend/src/modules/pets/pages/patients-page.tsx`, estilos `patients.css`, tipos/servicios de pets; posiblemente nuevo submódulo/componentes de historial clínico bajo `modules/pets` o `modules/clinical-history` según patrón existente.
- **Backend**: nuevo dominio de historia clínica en módulo apropiado (probable `pets` o módulo clínico dedicado), controlador/servicio/repositorio/DTOs, pruebas unitarias/e2e.
- **Datos**: nuevo modelo Prisma para historia clínica + secuencia/estrategia de numeración; migración pendiente de autorización.
- **Permisos/RBAC**: HU-29 es Veterinario en matriz; se debe mapear a permisos existentes o proponer permiso específico sin modificar catálogo RBAC fuera de lo autorizado.
- **Dependencias/referencias**: HU-30 solo referencia de coexistencia futura; HU-33 solo referencia de estructura visual/contenido; no implementar sus funcionalidades.
