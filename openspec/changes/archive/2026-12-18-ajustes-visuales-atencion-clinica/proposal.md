## Why

La atención clínica (HU-30, HU-31) y la receta (HU-34, HU-35, HU-36) funcionan, pero el veterinario las usa en dos lugares que no se conectan:
- La atención es un formulario largo. La parte de arriba muestra la cita con un identificador recortado (`#a1b2c3d4`) y no dice nada del paciente, como especie, edad o peso.
- La receta se abre en un modal aparte, con su propio botón de guardar.
- Si el veterinario guarda la atención antes de guardar la receta, la receta queda en solo lectura. Lo que escribió se pierde sin aviso.
- Los botones «Agregar Insumo» y «Adjuntar archivo» abren un modal que dice «Sección reservada», sin ninguna función.

Este cambio aplica el prototipo aprobado («Atención clínica», «Receta médica en PDF»): una sola página por secciones, con el paciente siempre a la vista y la receta dentro de la página. No se toca el módulo de citas.

## What Changes

- **Una sola vista de trabajo**, sin pasos ni pestañas, con el diseño aprobado del prototipo: cabecera del paciente arriba, la consulta a la izquierda y la receta a la derecha.
- **Cabecera del paciente**:
  - Una banda azul con la ilustración de la especie, el nombre en grande, el estado de la cita (con un punto animado mientras está en curso), y la edad y el peso en etiquetas con icono.
  - Un recuadro con la cita, el propietario y el número de historia clínica, que enlaza a `/pets/:patientId?tab=historia`.
  - Debajo, una franja ámbar con los antecedentes de la historia clínica y el enlace «Ver historia».
  - Los datos vienen de `GET /pets/:patientId` y `GET /pets/:patientId/clinical-history`, que ya existen.
- **Tarjeta Consulta**: razón de cita, diagnóstico y observaciones, con el contador dentro de cada campo y las mismas validaciones y mensajes de HU-30 y HU-31.
- **Tarjeta Receta médica, con aspecto de talonario**: la receta de HU-34 se muestra dentro de la página en lugar de un modal aparte, con la misma lógica de Darwin.
  - Encabezado con la marca «Rx», el veterinario, la fecha y una etiqueta de estado: «Guardada», «Sin guardar» o «Solo lectura».
  - Cada medicamento es una tarjeta con un icono de cápsula de color y la dosis, frecuencia, duración y vía en etiquetas con icono.
  - En la página quedan la lista de medicamentos con «Editar» y «Retirar», «Indicaciones generales» y «Observaciones», y los botones «Guardar receta médica» y «Generar PDF» (HU-36).
  - **Modal «Agregar medicamento»**: tiene los campos del medicamento de Darwin (nombre, presentación, concentración, dosis con unidad, vía, frecuencia y duración), con las mismas validaciones. Cada «Agregar» suma un medicamento a la lista. «Editar» abre el mismo modal con los datos cargados y el botón «Actualizar».
- **Protección de la receta**: «Guardar Atención Clínica» queda bloqueado, con un aviso, mientras la receta tenga cambios sin guardar. Así no se pierde la receta al finalizar la cita.
- **Barra de acciones flotante** abajo: etiquetas de avance («✓ Consulta», «✓ Receta» o «Receta sin guardar»), «Cancelar» y «Guardar Atención Clínica».
- **Confirmación al guardar**: un diálogo «¿Guardar la atención de {paciente}?» explica que la cita pasa a Finalizada y que la consulta y la receta quedan en solo lectura.
- **Estado finalizado**:
  - Después de guardar, la página no vuelve a la agenda. Muestra la atención en solo lectura, con «Ver historia clínica», «Generar PDF» de la receta (con `prescriptions:export`), «Corregir» (que sigue llevando a HU-32) y «Volver a citas».
  - La misma vista se muestra al abrir una cita que ya tiene atención.
- **Espacios reservados**: se quitan los botones «Agregar Insumo» y «Adjuntar archivo» y su modal sin función.
  - El prototipo ya muestra cómo serán las tarjetas de Procedimientos, Archivos e Insumos, con el mismo estilo y su botón punteado «+ Agregar».
  - Esas tarjetas se agregarán cuando se implementen HU-39/41, HU-45 y HU-43/44. Hasta entonces, la columna izquierda muestra solo la consulta y la derecha solo la receta.

No cambia ningún endpoint, permiso, regla ni mensaje de negocio.

## Capabilities

### New Capabilities
- `clinical-attention-page-ui`: página de atención clínica por secciones, con la cabecera del paciente, la receta dentro de la página, la protección de la receta sin guardar y el estado finalizado.

### Modified Capabilities
- `clinical-attention-registration`: el requisito «Espacios de integración para HU futuras» deja de pedir botones de insumos y archivos sin función; la receta queda integrada como una sección.

## Impact

- **Actor**: Veterinario. El Técnico solo consulta.
- **HU relacionadas**: HU-30, 31, 34, 35 y 36. Se conservan todos sus criterios.
- **Límite con el Módulo 2 (citas)**: no se modifica ningún archivo de la agenda.
  - **Sin cambios**: `appointments-page`, `appointments-table` (el botón «Atender»), `appointments-api.ts`, `types.ts`, `scheduling/routes.tsx`, `appointments.css` y los controladores de citas del backend.
  - **Se mantiene la URL** `/appointments/appointments/:id/clinical-attention`, así el botón «Atender» de la agenda sigue funcionando sin cambios.
  - **Único archivo tocado dentro de `modules/scheduling/`**: `clinical-attention-page.tsx`, que es del Módulo 1 (HU-30). Pasa a ser una reexportación de una línea hacia el nuevo módulo `modules/clinical-attention/`. Su prueba se mueve al módulo nuevo.
- **Frontend del Módulo 1**:
  - Nuevo `modules/clinical-attention/` con la página, la cabecera, la consulta y el estado finalizado.
  - En `modules/prescriptions/`, el modal de Darwin se divide en `PrescriptionSection` (lista, indicaciones, observaciones, guardar y PDF) y `MedicationDialog` (su formulario de medicamento dentro de un modal). La lógica y los mensajes no cambian.
- **Backend**: sin cambios.
- **Pruebas**: se mueve y amplía la prueba de la atención y se ajusta `prescription-modal.test.tsx` a la sección y al modal de medicamento.
- **Fuera de este cambio**:
  - La corrección de la atención (HU-32).
  - Los insumos (HU-43/44) y los archivos (HU-45+).
  - La línea de tiempo de la historia (HU-33).
  - La consulta de la receta desde la ficha del paciente.
- **Coordinación**:
  - Avisar a Darwin, autor de la receta, y a Dlmaza, autor de HU-30, de la reestructuración.
  - Las 34 clases `clinical-attention-*` de `appointments.css` quedan sin uso. Se eliminarán después, de acuerdo con el Módulo 2.
