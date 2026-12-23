import { describe, expect, it, vi } from 'vitest';
import { ApiException } from '../../../common/errors/api-exception.js';
import { ageLabel, fileNameFor, GeneratePrescriptionPdfService } from './generate-prescription-pdf.service.js';
import { PRESCRIPTION_MESSAGES as M } from './prescription-rules.js';

const APPOINTMENT_ID = '11111111-1111-4111-8111-111111111111';
const ISSUED = new Date('2026-12-17T15:30:00.000Z');

const decimal = (value: number) => ({ toString: () => String(value) });

const item = (overrides: Record<string, unknown> = {}) => ({
  id: 'it-1',
  position: 0,
  medicationName: 'Amoxicilina',
  presentation: 'Tabletas',
  concentration: null,
  doseAmount: decimal(1.5),
  doseUnit: 'TABLET',
  route: 'ORAL',
  frequency: 'Cada 12 horas',
  duration: '7 días',
  ...overrides,
});

function appointment(prescription: Record<string, unknown> | null) {
  return {
    id: APPOINTMENT_ID,
    numero: 128,
    estado: 'FINALIZADA',
    sala: { sucursal: { nombre: 'Sucursal Centro', direccion: 'Av. Universitaria' } },
    paciente: {
      id: 'p-1',
      code: 'PAC-000001',
      name: 'Max',
      gender: 'MALE',
      birthDate: new Date('2023-05-10T00:00:00.000Z'),
      weightKg: decimal(28.5),
      species: { name: 'Canino' },
      breed: { name: 'Labrador' },
      client: {
        id: 'c-1',
        person: {
          identification: '1710034065',
          firstName: 'Sofía',
          lastName: 'Herrera',
          phoneCountryCode: '+593',
          phone: '0991234567',
          address: null,
        },
      },
    },
    prescription,
  };
}

const prescription = (items = [item()]) => ({
  id: 'rx-1',
  generalIndications: 'Con comida',
  observations: null,
  createdAt: ISSUED,
  updatedAt: ISSUED,
  createdBy: { id: 'u-1', person: { firstName: 'Valentina', lastName: 'Ruiz' } },
  updatedBy: null,
  items,
});

function build(found: unknown) {
  const repository = { findForPdf: vi.fn(async () => found) };
  return { repository, service: new GeneratePrescriptionPdfService(repository as never) };
}

async function rejection(promise: Promise<unknown>) {
  const error = await promise.catch((cause: unknown) => cause);
  expect(error).toBeInstanceOf(ApiException);
  return error as ApiException;
}

describe('GeneratePrescriptionPdfService (HU-36)', () => {
  it('genera el PDF de una receta válida con su nombre de archivo (Esc. 1)', async () => {
    const { service, repository } = build(appointment(prescription()));

    const result = await service.generate(APPOINTMENT_ID, new Date('2026-12-18T14:00:00.000Z'));

    expect(repository.findForPdf).toHaveBeenCalledWith(APPOINTMENT_ID);
    expect(result.fileName).toBe('receta-PAC-000001-20261217.pdf');
    expect(result.content.subarray(0, 5).toString()).toBe('%PDF-');
  });

  it.each([
    ['sin receta guardada', null],
    ['sin medicamentos', prescription([])],
    ['con dosis en cero', prescription([item({ doseAmount: decimal(0) })])],
    ['sin frecuencia', prescription([item(), item({ frequency: ' ' })])],
    ['sin duración', prescription([item({ duration: '' })])],
  ])('bloquea la generación de una receta %s (Esc. 2)', async (_case, stored) => {
    const error = await rejection(build(appointment(stored)).service.generate(APPOINTMENT_ID));

    expect(error).toMatchObject({ message: M.pdfIncomplete, statusCode: 422, code: 'PRESCRIPTION_PDF_INCOMPLETE' });
  });

  it('responde 404 si la cita no existe o el id no es válido', async () => {
    expect((await rejection(build(null).service.generate(APPOINTMENT_ID))).statusCode).toBe(404);
    expect((await rejection(build(null).service.generate('abc'))).message).toBe(M.notFound);
  });
});

describe('utilidades del PDF', () => {
  it.each([
    ['2023-05-10', '3 años'],
    ['2025-12-17', '1 año'],
    ['2026-06-18', '5 meses'],
    ['2026-11-17', '1 mes'],
    ['2026-12-10', 'Menos de 1 mes'],
  ])('calcula la edad desde %s', (birth, label) => {
    expect(ageLabel(new Date(`${birth}T00:00:00.000Z`), ISSUED)).toBe(label);
  });

  it('nombra el archivo con el código del paciente y la fecha de emisión en Ecuador', () => {
    expect(fileNameFor('PAC-000007', new Date('2026-12-18T03:00:00.000Z'))).toBe('receta-PAC-000007-20261217.pdf');
  });
});
