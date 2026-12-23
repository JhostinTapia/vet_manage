## Context

- **Referencia**: el prototipo aprobado, pantallas «Atención clínica» y «Receta médica en PDF», con la base visual `common/ui/` y `.vm-scope`.
- **Atención clínica**:
  - La página está en `modules/scheduling/appointments/clinical-attention-page.tsx`, la escribió Dlmaza para HU-30 y está registrada en `scheduling/routes.tsx` (Módulo 2).
  - Usa `appointmentsApi`: `getClinicalAttentionContext`, `startClinicalAttention` y `registerClinicalAttention`.
- **Receta**:
  - `modules/prescriptions/components/prescription-modal.tsx` (686 líneas), de Darwin para HU-34 y HU-36.
  - Se guarda aparte con `PUT /scheduling/appointments/:id/prescription`.
  - La API solo permite editarla mientras la cita está `EN_CURSO` y la atención no se ha guardado (`readOnlyReason`).
- **Contexto de la atención**: `ClinicalAttentionContext` trae el id, nombre y estado del paciente, el cliente, el número de historia y la atención existente. No trae especie, edad ni peso. Esos datos se completan con `patientApi.findById`.

## Goals / Non-Goals

**Goals:**
- Una sola página por secciones, con el paciente a la vista mientras se atiende.
- La receta dentro de la página, sin perder el comportamiento de HU-34.
- Que la receta no se pierda al guardar la atención.
- No modificar ningún archivo del Módulo 2.

**Non-Goals:**
- Cambiar endpoints, permisos, mensajes o reglas.
- Guardar la atención y la receta en una sola operación. Sería un cambio de backend en los endpoints de citas.
- HU-32, HU-33, HU-43/44 y HU-45+.

## Decisions

### 1. Módulo propio y reexportación para no tocar citas
- La lógica se mueve a `modules/clinical-attention/`:

| Archivo | Responsabilidad |
|---|---|
| `pages/clinical-attention-page.tsx` | Carga del contexto (sin cambios), estados y composición |
| `components/attention-patient-header.tsx` | Banda del paciente, recuadro de cita e historia, y franja de antecedentes |
| `components/species-illustration.tsx` | Ilustración SVG por especie (perro, gato y una huella genérica para las demás) |
| `components/attention-card.tsx` | Tarjeta común: icono de color, título, contador, cuerpo y pie opcional |
| `components/attention-consultation-section.tsx` | Tarjeta Consulta: razón, diagnóstico y observaciones con contadores dentro del campo |
| `components/attention-finished-view.tsx` | Vista de solo lectura con las acciones finales |
| `components/attention-action-dock.tsx` | Barra flotante con las etiquetas de avance y los botones |
| `components/finish-attention-dialog.tsx` | Confirmación antes de guardar la atención |
| `attention-rules.ts` | `reasonError` (con mensaje específico «El motivo de la consulta debe tener al menos 10 caracteres» para `< 10` caracteres), `diagnosisError`, `observationsError` y `countWords` |

- `scheduling/appointments/clinical-attention-page.tsx` queda así: `export { ClinicalAttentionPage } from '../../clinical-attention/pages/clinical-attention-page';`. De esta forma, `scheduling/routes.tsx`, la URL y el botón «Atender» no cambian.
- La página nueva no importa `appointments.css`.
- `appointmentsApi` y los tipos de `scheduling/appointments/types.ts` se importan sin modificarlos.
- **Alternativa descartada**: mover la ruta a `router.tsx` o a un archivo de rutas propio. Obligaría a editar `scheduling/routes.tsx`, que es del Módulo 2.

### 2. Cabecera del paciente
- **Banda azul** con un degradado suave (`#2F57C8` a `#5B8BF5`) y una huella grande como marca de agua:
  - Botón de volver a `/appointments/appointments`.
  - Ilustración de la especie en un círculo claro.
  - Nombre del paciente en 28 px y el estado de la cita en una etiqueta translúcida. Mientras la cita está en curso, el punto de la etiqueta late; se detiene con `prefers-reduced-motion`.
  - Edad y peso en etiquetas con icono, y raza y sexo en otra etiqueta.
  - A la derecha, un recuadro translúcido con la fecha y hora de la cita, el propietario y el número HC, que enlaza a la ficha si el usuario tiene `medical-history:read`.
- **Franja de antecedentes**, en ámbar con un icono de aviso:
  - Muestra los antecedentes de la historia clínica, de `clinicalHistoryApi.getByPatient`, recortados a una línea, y el enlace «Ver historia».
  - Si no hay historia, la franja se reemplaza por el aviso que bloquea (decisión siguiente).
- **Origen de los datos**:
  - El paciente viene de `patientApi.findById(context.patient.id)`.
  - Si una de esas consultas falla, la cabecera muestra solo lo que trae el contexto y la atención no se bloquea.
  - El identificador recortado de la cita deja de mostrarse.
- **Avisos que bloquean**: se muestran como aviso destacado debajo de la cabecera, con los textos de `blockedReason` sin cambios.
  - Si falta la historia clínica, el aviso trae «Registrar historia clínica», que lleva a la pestaña Historia de la ficha.

### 3. Receta en la página y modal para cada medicamento
- **División del modal actual de Darwin**, sin cambios de lógica, validaciones ni mensajes:

| Pieza | Contenido |
|---|---|
| `PrescriptionSection` | Carga de la receta, datos de emisión (fecha y veterinario), lista de medicamentos con «Editar» y «Retirar» (con su confirmación), «Indicaciones generales» y «Observaciones» (máximo 100 caracteres cada una), «Guardar receta médica», «Generar PDF», aviso de cambios sin guardar y modo solo lectura |
| `MedicationDialog` | El formulario de medicamento actual (nombre, presentación, concentración, dosis, unidad, vía, frecuencia y duración) dentro de un modal pequeño con el estilo de `ConfirmDialog`. Título «Agregar medicamento» o «Editar medicamento», botón «Agregar» o «Actualizar», y «Cancelar» |
| `usePrescription` | Estado compartido: la vista, los ítems, `dirty`, guardar, retirar y generar el PDF. Se extrae del modal actual |

- **En la página, como «Sección 2 · Receta médica»**:
  - Encabezado con el número de medicamentos y el botón «Agregar medicamento», que abre `MedicationDialog` vacío.
  - Cada medicamento se muestra en una fila con nombre y presentación, y debajo dosis, vía, frecuencia y duración, con los botones «Editar» (abre `MedicationDialog` con los datos) y «Retirar».
  - Si no hay medicamentos: «Aún no se han agregado medicamentos a la receta. La receta es opcional».
  - Al pie, «Indicaciones generales» y «Observaciones», y una fila de acciones con el aviso «Cambios sin guardar», «Generar PDF» y «Guardar receta médica».
- **Ventaja del modal**: no puede quedar un medicamento a medio editar mientras se guarda, así que el aviso `EDITING_PENDING` deja de aparecer en la práctica. La regla se conserva por seguridad.
- **Receta opcional**: la atención se puede guardar sin receta. Si el veterinario empieza una receta, debe tener al menos un medicamento para guardarla, la misma regla de HU-34.
- **Generar PDF (HU-36)**:
  - El botón aparece en la sección de la receta, junto a «Guardar receta médica», con `prescriptions:export`. Sirve durante la atención, después de guardar la receta, con las mismas validaciones: «Guarde los cambios de la receta antes de generar el PDF» y receta incompleta.
  - También aparece en las acciones de la vista finalizada.
- **Solo lectura**: la sección muestra la receta guardada con las indicaciones y observaciones, sin «Agregar», «Editar» ni «Retirar», y con «Generar PDF».
- **`PrescriptionModal`** queda como contenedor fino de `PrescriptionSection`, por si se usa en otro lugar, por ejemplo en HU-35.

### 4. Protección contra perder la receta
- **Bloqueo**: la página sabe si la receta tiene cambios sin guardar por `onDirtyChange`. Mientras los tenga, «Guardar Atención Clínica» queda deshabilitado y la barra muestra «Guarde o descarte los cambios de la receta antes de finalizar la atención».
- **Salir de la página**: al pulsar «Cancelar» o «Volver a citas» con cambios en la consulta o en la receta, se pide confirmar con `ConfirmDialog`.
- **Alternativa descartada**: que «Guardar Atención Clínica» guarde la receta antes. Serían dos peticiones que no se completan juntas: si la segunda falla, la cita queda a medias. Además, cambiaría el flujo de HU-34.

### 5. Estado finalizado
- **Al guardar con éxito**:
  - Se muestra el toast de HU-30 y se vuelve a pedir el contexto.
  - La página pasa a la vista de solo lectura, con la consulta, la receta y la fecha y el usuario del registro.
- **Acciones**:
  - «Ver historia clínica».
  - «Generar PDF» de la receta, si hay receta y el usuario tiene `prescriptions:export`.
  - «Corregir», que mantiene el aviso actual de HU-32 hasta que esa HU se implemente.
  - «Volver a citas».
- **Cita que ya tiene atención**: muestra esta misma vista, en lugar del formulario con el aviso de error.

### 6. Diseño aprobado: una sola vista de trabajo
La atención se hace todos los días: todo se ve en una pantalla, sin pasos ni pestañas, con elementos visuales que orientan sin saturar.
- **Disposición**: dos columnas que usan todo el ancho (7/5). A la izquierda va la Consulta y debajo las tarjetas base deshabilitadas («Próximamente») de Procedimientos y Archivos lado a lado. A la derecha va la Receta y debajo la tarjeta base deshabilitada («Próximamente») de Insumos utilizados, listas para conectarse en Sprint 4.
- **Tarjetas (`AttentionCard`)**:
  - Fondo blanco, radio de 22 px y sombra suave.
  - Encabezado con un icono en un cuadro de color: Consulta en azul con estetoscopio, Receta en azul con «Rx», Procedimientos en morado, Archivos en ámbar e Insumos en verde. Al lado, el título y un contador.
- **Receta tipo talonario**:
  - Encabezado con un degradado azul muy claro, la marca «Rx», «Dra. {veterinario} · {fecha}» y la etiqueta de estado.
  - Cada medicamento es una tarjeta con un icono de cápsula de dos tonos, en un color distinto por posición, con el nombre, la presentación y la concentración.
  - Debajo, etiquetas con icono: dosis, frecuencia, duración y vía. «Editar» y «Retirar» son iconos a la derecha.
  - Botón punteado «+ Agregar medicamento», que abre el modal.
  - Indicaciones y observaciones, y abajo «Generar PDF» y «Guardar receta», del mismo ancho.
- **Ningún texto suelto**:
  - Los estados son etiquetas.
  - Los contadores van dentro del campo.
  - Las listas vacías muestran el botón punteado de agregar en lugar de un mensaje.
  - No hay textos de ayuda bajo los títulos.
- **Barra de acciones flotante** (`AttentionActionDock`):
  - Una tarjeta blanca centrada abajo, de hasta unos 860 px, con sombra.
  - **Atención en curso**: las etiquetas «✓ Consulta» (cuando los campos obligatorios son válidos), y «✓ Receta» o «Receta sin guardar»; luego «Cancelar» y «Guardar Atención Clínica» (deshabilitado hasta que los campos obligatorios de la consulta sean válidos y la receta no tenga cambios sin guardar).
  - **Atención finalizada**: «Corregir», «Ver historia clínica» y «Generar PDF».
- **Confirmación** (`FinishAttentionDialog`): un diálogo centrado con un icono de visto, el título «¿Guardar la atención de {paciente}?» y el texto «La cita pasará a Finalizada. La consulta y la receta quedarán en solo lectura y solo se podrán corregir». Los botones son «Seguir editando» y «Guardar atención».
- **Toasts**: arriba a la derecha, para que no tapen la barra.
- **Tipografía**: cuerpo de 14 px con interlineado 1,5 a 1,6, etiquetas de 13 px, títulos de tarjeta de 16 px y nombre del paciente de 28 px.
- **Campos**: fondo `#FBFCFE`, que pasa a blanco al enfocarlos. En el modal de medicamento, rejilla de 12 columnas: medicamento 8 y concentración 4; presentación 6 y vía 6; dosis (cantidad de unos 76 px con su unidad) 6 y frecuencia 6; duración 6.
- **Ancho menor**: por debajo de 1080 px las columnas se apilan; por debajo de 560 px los campos del modal ocupan una columna.
- **Estilos**: dentro de `.vm-scope`, con las clases `vm-*` y un CSS propio, `clinical-attention.css`. La ilustración de la especie es un SVG en línea, sin imágenes externas.

## Risks / Trade-offs

| Riesgo | Mitigación |
|---|---|
| El Módulo 2 cambia `appointmentsApi` o los tipos que importamos. | Son de solo lectura para nosotros. Las pruebas de la página fallan si cambian. Se coordina con el Módulo 2 cualquier cambio. |
| Reestructurar el código de la receta, que es de Darwin. | Se reutilizan sus campos, validaciones, mensajes y llamadas; solo cambia el contenedor. Su formulario de medicamento pasa tal cual al modal. `prescription-modal.test.tsx` se adapta. Se le avisa antes del PR. |
| Bloquear el guardado de la atención molesta si el veterinario no quiere receta. | Solo se bloquea si hay cambios de receta sin guardar. Una receta vacía o descartada no bloquea. |
| Quedan clases sin uso en `appointments.css`. | Se anotan en el PR para limpiarlas con el Módulo 2. |

## Migration Plan

- El cambio se despliega solo, sin cambios en la API ni en los datos.
- Si hay que revertirlo, se revierte el PR. La ruta y la reexportación mantienen compatible el registro de rutas.

## Open Questions

- ¿El modal de receta se sigue usando en otro lugar? Si no, `PrescriptionModal` puede eliminarse cuando se haga HU-35 (consultar la receta desde la historia).
