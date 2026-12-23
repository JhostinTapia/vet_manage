import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { renderPrescriptionPdf, type PrescriptionPdfData } from './prescription-pdf.js';

const item = {
  medicationName: 'Amoxicilina',
  concentration: '250 mg',
  presentation: 'Tabletas',
  dose: '1 tableta(s)',
  route: 'Oral',
  frequency: 'Cada 12 horas',
  duration: '7 días',
};

const data = (overrides: Partial<PrescriptionPdfData> = {}): PrescriptionPdfData => ({
  appointmentNumber: 128,
  branch: { name: 'Sucursal Centro', address: 'Av. Universitaria, Loja' },
  issuedAtLabel: '17-12-2026 10:30',
  generatedAtLabel: '18-12-2026 09:15',
  veterinarian: 'Valentina Ruiz',
  patient: { name: 'Max', code: 'PAC-000001', species: 'Canino', breed: 'Labrador', gender: 'Macho', age: '3 años', weight: '28,5 kg' },
  owner: { name: 'Sofía Herrera', identification: '1710034065', phone: '+593 0991234567', address: 'Calle Sucre 12-34' },
  items: [item],
  generalIndications: 'Administrar con comida',
  observations: null,
  ...overrides,
});

// pdfkit escribe cada línea como [<hex> kerning <hex>] TJ en WinAnsi; se juntan los pedazos.
const textOf = (pdf: Buffer) =>
  [...pdf.toString('latin1').matchAll(/\[([^\]]*)\] TJ/g)]
    .map(([, parts]) => [...parts.matchAll(/<([0-9a-f]*)>/gi)].map(([, hexText]) => Buffer.from(hexText, 'hex').toString('latin1')).join(''))
    .join('\n');
const pages = (pdf: Buffer) => (pdf.toString('latin1').match(/\/Type \/Page\b/g) ?? []).length;

describe('renderPrescriptionPdf (HU-36)', () => {
  it('genera un PDF con los datos de la receta, el paciente, el propietario y el veterinario (Esc. 1)', async () => {
    const pdf = await renderPrescriptionPdf(data(), null, { compress: false });
    const content = textOf(pdf);

    expect(pdf.subarray(0, 5).toString()).toBe('%PDF-');
    expect(pages(pdf)).toBe(1);
    for (const text of [
      'Receta médica',
      '17-12-2026 10:30',
      'Max',
      'PAC-000001',
      'Sofía Herrera',
      'Valentina Ruiz',
      'Amoxicilina',
      'Tabletas',
      '1 tableta(s)',
      'Cada 12 horas',
      '1710034065',
      'Duración del',
      'Administrar con comida',
      'Sin registrar',
    ]) {
      expect(content, text).toContain(text);
    }
  });

  it('incluye el logo de VetManage cuando está disponible', async () => {
    const logo = await readFile(new URL('../assets/vetmanage-logo.jpeg', import.meta.url));
    const pdf = await renderPrescriptionPdf(data(), logo, { compress: false });

    expect(pdf.toString('latin1')).toContain('/Subtype /Image');
  });

  it('reparte un listado largo en varias páginas numeradas', async () => {
    const pdf = await renderPrescriptionPdf(data({ items: Array.from({ length: 20 }, () => item) }), null, { compress: false });

    expect(pages(pdf)).toBeGreaterThan(1);
    expect(textOf(pdf)).toContain(`Página 2 de ${pages(pdf)}`);
  });
});
