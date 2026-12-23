import PDFDocument from 'pdfkit';

// Datos ya formateados que imprime la receta (HU-36).
export type PrescriptionPdfData = {
  appointmentNumber: number;
  branch: { name: string; address: string } | null;
  issuedAtLabel: string;
  generatedAtLabel: string;
  veterinarian: string;
  patient: { name: string; code: string; species: string; breed: string; gender: string; age: string; weight: string };
  owner: { name: string; identification: string; phone: string; address: string };
  items: {
    medicationName: string;
    concentration: string | null;
    presentation: string;
    dose: string;
    route: string;
    frequency: string;
    duration: string;
  }[];
  generalIndications: string | null;
  observations: string | null;
};

const COLORS = {
  brand: '#3d6ce9',
  brandSoft: '#edf2ff',
  green: '#2e9d6a',
  text: '#17202a',
  muted: '#6b7785',
  line: '#dfe6ec',
  zebra: '#f7f9fc',
};

const PAGE = { margin: 40, width: 595.28, height: 841.89 };
const CONTENT_WIDTH = PAGE.width - PAGE.margin * 2;
const FOOTER_SPACE = 46;

type Doc = PDFKit.PDFDocument;

// Columnas del listado de medicamentos (suman el ancho útil de la página).
const COLUMNS = [
  { key: 'index', label: 'N.º', width: 26 },
  { key: 'medication', label: 'Medicamento', width: 118 },
  { key: 'presentation', label: 'Presentación', width: 76 },
  { key: 'dose', label: 'Dosis', width: 64 },
  { key: 'route', label: 'Vía', width: 66 },
  { key: 'frequency', label: 'Frecuencia', width: 82 },
  { key: 'duration', label: 'Duración del tratamiento', width: 83.28 },
] as const;

function sectionTitle(doc: Doc, title: string, y: number) {
  doc.rect(PAGE.margin, y, 3, 13).fill(COLORS.brand);
  doc.fillColor(COLORS.text).font('Helvetica-Bold').fontSize(11).text(title, PAGE.margin + 9, y + 1);
  return y + 20;
}

// Bloque de datos en dos columnas de etiqueta/valor dentro de un recuadro.
function infoCard(doc: Doc, x: number, y: number, width: number, title: string, rows: [string, string][]) {
  const padding = 10;
  const labelWidth = 70;
  const valueWidth = width - padding * 2 - labelWidth;
  doc.font('Helvetica').fontSize(9);
  const heights = rows.map(([, value]) => Math.max(doc.heightOfString(value || '—', { width: valueWidth }), 11));
  const height = padding * 2 + 16 + heights.reduce((sum, h) => sum + h + 4, 0);

  doc.roundedRect(x, y, width, height, 6).lineWidth(0.8).fillAndStroke('#ffffff', COLORS.line);
  doc.fillColor(COLORS.brand).font('Helvetica-Bold').fontSize(9).text(title.toUpperCase(), x + padding, y + padding, {
    characterSpacing: 0.6,
  });

  let rowY = y + padding + 16;
  rows.forEach(([label, value], index) => {
    doc.fillColor(COLORS.muted).font('Helvetica').fontSize(8.5).text(label, x + padding, rowY, { width: labelWidth });
    doc.fillColor(COLORS.text).font('Helvetica-Bold').fontSize(9).text(value || '—', x + padding + labelWidth, rowY, {
      width: valueWidth,
    });
    rowY += heights[index] + 4;
  });
  return height;
}

function header(doc: Doc, data: PrescriptionPdfData, logo: Buffer | null) {
  const top = PAGE.margin;
  const logoSize = 74;
  if (logo) {
    doc.save();
    doc.roundedRect(PAGE.margin, top, logoSize, logoSize, 12).clip();
    doc.image(logo, PAGE.margin, top, { fit: [logoSize, logoSize] });
    doc.restore();
  }
  const textX = PAGE.margin + (logo ? logoSize + 14 : 0);

  doc.fillColor(COLORS.text).font('Helvetica-Bold').fontSize(20).text('Receta médica', textX, top + 8);
  doc.fillColor(COLORS.muted).font('Helvetica').fontSize(9);
  if (data.branch) {
    doc.text(data.branch.name, textX, top + 34, { width: 230 });
    doc.text(data.branch.address, textX, doc.y + 1, { width: 230 });
  } else {
    doc.text('VetManage · Sistema integral veterinario', textX, top + 34, { width: 230 });
  }

  // Recuadro con la fecha de emisión y el número de cita.
  const boxWidth = 150;
  const boxX = PAGE.width - PAGE.margin - boxWidth;
  doc.roundedRect(boxX, top + 4, boxWidth, 58, 6).fill(COLORS.brandSoft);
  doc.fillColor(COLORS.brand).font('Helvetica-Bold').fontSize(8).text('FECHA DE EMISIÓN', boxX + 12, top + 13, {
    characterSpacing: 0.5,
  });
  doc.fillColor(COLORS.text).font('Helvetica-Bold').fontSize(12).text(data.issuedAtLabel, boxX + 12, top + 25);
  doc.fillColor(COLORS.muted).font('Helvetica').fontSize(8.5).text(`Cita N.º ${data.appointmentNumber}`, boxX + 12, top + 44);

  const lineY = top + logoSize + 10;
  doc.moveTo(PAGE.margin, lineY).lineTo(PAGE.width - PAGE.margin, lineY).lineWidth(2).strokeColor(COLORS.brand).stroke();
  doc.moveTo(PAGE.margin + CONTENT_WIDTH * 0.7, lineY).lineTo(PAGE.width - PAGE.margin, lineY).strokeColor(COLORS.green).stroke();
  return lineY + 16;
}

// Encabezado de la tabla; crece si algún título ocupa dos líneas.
function tableHeader(doc: Doc, y: number) {
  doc.font('Helvetica-Bold').fontSize(8.5);
  const height = Math.max(...COLUMNS.map((column) => doc.heightOfString(column.label, { width: column.width - 12 }))) + 14;
  doc.rect(PAGE.margin, y, CONTENT_WIDTH, height).fill(COLORS.brand);
  let x = PAGE.margin;
  doc.fillColor('#ffffff');
  for (const column of COLUMNS) {
    doc.text(column.label, x + 6, y + 7, { width: column.width - 12 });
    x += column.width;
  }
  return y + height;
}

function ensureSpace(doc: Doc, y: number, needed: number) {
  if (y + needed <= PAGE.height - PAGE.margin - FOOTER_SPACE) return y;
  doc.addPage();
  return PAGE.margin;
}

// Alto de una celda medido con la misma fuente con la que se imprime.
function cellHeight(doc: Doc, column: (typeof COLUMNS)[number], text: string, concentration: string | null) {
  const width = column.width - 12;
  if (column.key === 'medication') {
    const name = doc.font('Helvetica-Bold').fontSize(9).heightOfString(text.split('\n')[0], { width });
    return concentration ? name + 1 + doc.font('Helvetica').fontSize(8).heightOfString(concentration, { width }) : name;
  }
  return doc.font(column.key === 'index' ? 'Helvetica-Bold' : 'Helvetica').fontSize(9).heightOfString(text, { width });
}

function medicationsTable(doc: Doc, data: PrescriptionPdfData, startY: number) {
  let y = tableHeader(doc, startY);
  data.items.forEach((item, index) => {
    const cells: Record<(typeof COLUMNS)[number]['key'], string> = {
      index: String(index + 1),
      medication: item.concentration ? `${item.medicationName}\n${item.concentration}` : item.medicationName,
      presentation: item.presentation,
      dose: item.dose,
      route: item.route,
      frequency: item.frequency,
      duration: item.duration,
    };
    const height = Math.max(...COLUMNS.map((column) => cellHeight(doc, column, cells[column.key], item.concentration))) + 14;

    const nextY = ensureSpace(doc, y, height);
    if (nextY !== y) y = tableHeader(doc, nextY);

    if (index % 2 === 1) doc.rect(PAGE.margin, y, CONTENT_WIDTH, height).fill(COLORS.zebra);
    let x = PAGE.margin;
    for (const column of COLUMNS) {
      const bold = column.key === 'medication' || column.key === 'index';
      doc.fillColor(column.key === 'index' ? COLORS.brand : COLORS.text).font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(9);
      if (column.key === 'medication' && item.concentration) {
        doc.text(item.medicationName, x + 6, y + 7, { width: column.width - 12 });
        doc.fillColor(COLORS.muted).font('Helvetica').fontSize(8).text(item.concentration, x + 6, doc.y + 1, {
          width: column.width - 12,
        });
      } else {
        doc.text(cells[column.key], x + 6, y + 7, { width: column.width - 12 });
      }
      x += column.width;
    }
    y += height;
    doc.moveTo(PAGE.margin, y).lineTo(PAGE.width - PAGE.margin, y).lineWidth(0.5).strokeColor(COLORS.line).stroke();
  });
  return y;
}

function textBlock(doc: Doc, title: string, value: string | null, y: number) {
  const text = value?.trim() || 'Sin registrar';
  doc.font('Helvetica').fontSize(9.5);
  const height = doc.heightOfString(text, { width: CONTENT_WIDTH - 24 }) + 34;
  y = ensureSpace(doc, y, height);
  doc.roundedRect(PAGE.margin, y, CONTENT_WIDTH, height, 6).fill(COLORS.zebra);
  doc.fillColor(COLORS.brand).font('Helvetica-Bold').fontSize(8.5).text(title.toUpperCase(), PAGE.margin + 12, y + 10, {
    characterSpacing: 0.5,
  });
  doc.fillColor(value?.trim() ? COLORS.text : COLORS.muted).font('Helvetica').fontSize(9.5).text(text, PAGE.margin + 12, y + 24, {
    width: CONTENT_WIDTH - 24,
  });
  return y + height;
}

function signature(doc: Doc, data: PrescriptionPdfData, y: number) {
  y = ensureSpace(doc, y + 30, 50);
  const width = 220;
  const x = PAGE.width - PAGE.margin - width;
  doc.moveTo(x, y + 20).lineTo(x + width, y + 20).lineWidth(0.8).strokeColor(COLORS.text).stroke();
  doc.fillColor(COLORS.text).font('Helvetica-Bold').fontSize(9.5).text(data.veterinarian, x, y + 26, { width, align: 'center' });
  doc.fillColor(COLORS.muted).font('Helvetica').fontSize(8.5).text('Veterinario responsable', x, doc.y + 1, { width, align: 'center' });
}

function footers(doc: Doc, data: PrescriptionPdfData) {
  const range = doc.bufferedPageRange();
  for (let index = range.start; index < range.start + range.count; index += 1) {
    doc.switchToPage(index);
    const y = PAGE.height - PAGE.margin - 14;
    doc.moveTo(PAGE.margin, y - 8).lineTo(PAGE.width - PAGE.margin, y - 8).lineWidth(0.5).strokeColor(COLORS.line).stroke();
    // Sin margen inferior para que el pie no abra una página nueva.
    doc.page.margins.bottom = 0;
    doc.fillColor(COLORS.muted).font('Helvetica').fontSize(7.5);
    doc.text(`Generado por VetManage el ${data.generatedAtLabel}`, PAGE.margin, y, { width: CONTENT_WIDTH / 2, lineBreak: false });
    doc.text(`Página ${index + 1} de ${range.count}`, PAGE.margin + CONTENT_WIDTH / 2, y, {
      width: CONTENT_WIDTH / 2,
      align: 'right',
      lineBreak: false,
    });
  }
}

export function renderPrescriptionPdf(
  data: PrescriptionPdfData,
  logo: Buffer | null,
  options: { compress?: boolean } = {},
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: PAGE.margin,
      bufferPages: true,
      compress: options.compress ?? true,
      info: { Title: `Receta médica - ${data.patient.name}`, Author: data.veterinarian, Creator: 'VetManage' },
    });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    let y = header(doc, data, logo);

    const gap = 12;
    const cardWidth = (CONTENT_WIDTH - gap) / 2;
    const patientHeight = infoCard(doc, PAGE.margin, y, cardWidth, 'Paciente', [
      ['Nombre', data.patient.name],
      ['Código', data.patient.code],
      ['Especie / raza', `${data.patient.species} / ${data.patient.breed}`],
      ['Sexo', data.patient.gender],
      ['Edad', data.patient.age],
      ['Peso', data.patient.weight],
    ]);
    const ownerHeight = infoCard(doc, PAGE.margin + cardWidth + gap, y, cardWidth, 'Propietario', [
      ['Nombre', data.owner.name],
      ['Identificación', data.owner.identification],
      ['Teléfono', data.owner.phone],
      ['Dirección', data.owner.address],
    ]);
    y += Math.max(patientHeight, ownerHeight) + 14;

    doc.fillColor(COLORS.muted).font('Helvetica').fontSize(9).text('Veterinario responsable: ', PAGE.margin, y, { continued: true });
    doc.fillColor(COLORS.text).font('Helvetica-Bold').text(data.veterinarian);
    y = doc.y + 14;

    y = sectionTitle(doc, `Medicamentos (${data.items.length})`, y);
    y = medicationsTable(doc, data, y) + 16;

    y = textBlock(doc, 'Indicaciones generales', data.generalIndications, y) + 10;
    y = textBlock(doc, 'Observaciones', data.observations, y);

    signature(doc, data, y);
    footers(doc, data);
    doc.end();
  });
}
