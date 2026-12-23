## 1. Módulo propio sin tocar citas

- [x] 1.1 Crear `modules/clinical-attention/` y mover la página, con la carga del contexto, el inicio de la atención y el guardado sin cambios. Extraer las validaciones a `attention-rules.ts` con sus pruebas.
- [x] 1.2 Dejar `scheduling/appointments/clinical-attention-page.tsx` como una reexportación de una línea y mover su prueba al módulo nuevo.
- [x] 1.3 Comprobar con `git diff --stat` que ningún otro archivo de `modules/scheduling/` ni de `scheduling/` del backend cambió.

## 2. Cabecera, consulta y disposición

- [x] 2.1 Crear `SpeciesIllustration` (perro, gato y huella genérica) y `AttentionPatientHeader`: banda azul con la ilustración, el nombre, el estado de la cita con su punto animado (respetando `prefers-reduced-motion`), las etiquetas de edad, peso, raza y sexo, y el recuadro con la cita, el propietario y el número HC.
- [x] 2.2 Franja de antecedentes con `clinicalHistoryApi.getByPatient` y «Ver historia», con la respuesta de respaldo si una consulta falla.
- [x] 2.3 Mostrar los avisos que bloquean con los textos de `blockedReason` en lugar de la franja, y «Registrar historia clínica» cuando falte la historia.
- [x] 2.4 Crear `AttentionCard` (icono de color, título, contador, cuerpo y pie) y la disposición en dos columnas, con la Consulta a la izquierda y la Receta a la derecha.
- [x] 2.5 Crear `AttentionConsultationSection` con razón, diagnóstico y observaciones, el contador dentro de cada campo y errores por campo, con los mismos mensajes.
- [x] 2.6 Crear `AttentionActionDock`, con las etiquetas de avance, «Cancelar» (con confirmación si hay cambios) y «Guardar atención clínica» (deshabilitado mientras la receta tenga cambios sin guardar).
- [x] 2.7 Crear `FinishAttentionDialog`, que confirma antes de guardar.

## 3. Receta en la página y modal de medicamento

- [x] 3.1 Extraer `usePrescription` del modal de Darwin (carga, ítems, `dirty`, guardar, retirar, generar PDF), sin cambios de lógica ni mensajes.
- [x] 3.2 Crear `MedicationDialog` con el formulario de medicamento actual y sus validaciones: «Agregar medicamento» con «Agregar», o «Editar medicamento» con «Actualizar».
- [x] 3.3 Crear `PrescriptionSection` con aspecto de talonario: encabezado con «Rx», veterinario, fecha y etiqueta de estado; tarjetas de medicamento con cápsula de color y etiquetas con icono (dosis, frecuencia, duración y vía), «Editar» y «Retirar»; botón punteado «+ Agregar medicamento»; «Indicaciones generales», «Observaciones», aviso de cambios sin guardar, «Generar PDF» y «Guardar receta médica». Incluir el modo solo lectura.
- [x] 3.4 Dejar `PrescriptionModal` como contenedor de `PrescriptionSection`.
- [x] 3.5 Bloquear «Guardar Atención Clínica» mientras la receta tenga cambios sin guardar, con el aviso.
- [x] 3.6 Adaptar `prescription-modal.test.tsx` y agregar pruebas de `MedicationDialog` (agregar, editar, cancelar, validaciones), de «Generar PDF» en la sección y del bloqueo.

## 4. Estado finalizado

- [x] 4.1 Crear `AttentionFinishedView`: la consulta y la receta en solo lectura, con el mismo diseño, la fecha y el usuario; la barra muestra Corregir, Ver historia clínica y Generar PDF (según `prescriptions:export`).
- [x] 4.2 Después de guardar, recargar el contexto y mostrar la vista finalizada en lugar de volver a la agenda.
- [x] 4.3 Mostrar la misma vista al abrir una cita que ya tiene atención.
- [x] 4.4 Quitar los botones «Agregar Insumo» y «Adjuntar archivo» y su modal sin función.

## 5. Verificación

- [x] 5.1 Pruebas de la página: cita confirmada que se inicia, cita en curso, cada aviso que bloquea, validaciones, guardado exitoso con la vista finalizada, cita ya atendida, error 409 de concurrencia y usuario sin permiso.
- [x] 5.2 Revisión visual contra el prototipo aprobado a 1440 px, 1080 px y 400 px.
- [x] 5.3 Pasar `npm test`, `make lint` y el chequeo de tipos del frontend.
- [x] 5.4 Prueba manual como Veterinario desde «Atender» en la agenda: atender sin receta, con receta, intentar finalizar con la receta sin guardar, generar el PDF durante la atención y en la vista finalizada, y ver la historia.
- [x] 5.5 En el PR: la lista de selectores para QA, la nota de las clases `clinical-attention-*` sin uso en `appointments.css` y el aviso a Darwin y Dlmaza.
