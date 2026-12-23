## Context

- HU-34 guarda una receta por cita (`Prescription.appointmentId @unique`) con sus medicamentos y la muestra en `PrescriptionModal`.
- El permiso `prescriptions:export` ya existe y el rol Veterinario lo tiene.
- Ningún proyecto tenía una librería de PDF. El logo de VetManage está en el frontend (`src/assets/logo.jpeg`, JPEG 640×640).

## Goals / Non-Goals

**Goals:** cubrir los 2 escenarios de HU-36 con un PDF legible que lleve el logo de VetManage.

**Non-Goals:** consultar recetas desde el historial (HU-35), enviar la receta por correo, firma digital.

## Decisions

### 1. El PDF se genera en la API con `pdfkit`
- La API ya tiene todos los datos (paciente, propietario, sucursal, veterinario). Así el documento sale igual sin importar el navegador, y el permiso `prescriptions:export` se valida en el servidor.
- `pdfkit` no necesita navegador ni binarios nativos, funciona en `node:24-alpine` y acepta JPEG.
- Alternativas descartadas:
  - Puppeteer o HTML a PDF: requiere Chromium en la imagen.
  - Generarlo en el frontend con jsPDF: duplica datos y reglas, y no valida el permiso en el servidor.

### 2. Logo como asset del módulo
- Copia en `src/modules/prescriptions/assets/vetmanage-logo.jpeg`. `nest-cli.json` la copia a `dist/modules/prescriptions/assets`.
- El servicio lo lee una vez con `new URL('../assets/…', import.meta.url)`. Si falta, el PDF se genera sin logo y se registra una advertencia.

### 3. Validación de la receta (Escenario 2)
- Se puede imprimir si hay receta guardada, con al menos un medicamento, y cada medicamento tiene nombre, presentación, dosis mayor a cero, unidad, vía, frecuencia y duración.
- La API responde 422 `PRESCRIPTION_PDF_INCOMPLETE` con el mensaje exacto del criterio.
- El frontend hace la misma validación antes de pedir el PDF. Si hay cambios sin guardar, pide guardarlos primero, porque el PDF se genera con la receta guardada.

### 4. Diseño del documento
- A4 con fuentes estándar de PDF (Helvetica), en el azul y el verde de VetManage.
- Encabezado: logo, título «Receta médica», sucursal y recuadro con la fecha de emisión y la cita.
- Tarjetas de Paciente y Propietario, y tabla de medicamentos con encabezado repetido en cada página.
- Bloques de indicaciones generales y observaciones, firma del veterinario y pie con «Generado por VetManage el …» y «Página X de Y».
- Fechas en `DD-MM-AAAA HH:mm` (America/Guayaquil) con `clinicDateTime`. Unidades y vías con las etiquetas de HU-34.

### 5. Descarga en el frontend
- `getBlob` hace la petición con la sesión, renueva el token si vence y convierte los errores JSON en `ApiError`.
- El modal crea un enlace temporal con `URL.createObjectURL` y descarga `receta-<paciente>-<DDMMAAAA>.pdf`.

## Risks / Trade-offs

- `pdfkit` suma unos 200 KB de dependencias a la API.
- Las fuentes estándar solo cubren WinAnsi (español incluido). Caracteres fuera de ese juego no se imprimen bien.
