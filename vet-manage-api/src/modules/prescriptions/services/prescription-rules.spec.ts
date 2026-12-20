import { describe, expect, it } from 'vitest';
import { ApiException } from '../../../common/errors/api-exception.js';
import { clinicDateTime, parseDoseAmount, PRESCRIPTION_MESSAGES as M, validatePrescription } from './prescription-rules.js';

const item = {
  medicationName: 'Amoxicilina',
  presentation: 'Tabletas',
  concentration: '250 mg',
  doseAmount: 1,
  doseUnit: 'TABLET',
  route: 'ORAL',
  frequency: 'Cada 12 horas',
  duration: '7 días',
};

function errorOf(run: () => unknown) {
  try {
    run();
  } catch (error) {
    expect(error).toBeInstanceOf(ApiException);
    return error as ApiException;
  }
  throw new Error('Se esperaba un error de validación');
}

describe('validatePrescription (HU-34)', () => {
  it('normaliza la receta válida y deja la concentración como opcional', () => {
    const result = validatePrescription({
      generalIndications: '  Dar con comida  ',
      observations: '',
      items: [{ ...item, medicationName: '  Amoxicilina   forte ', concentration: '   ', doseAmount: '1,5' }],
    });

    expect(result).toEqual({
      generalIndications: 'Dar con comida',
      observations: null,
      items: [{ ...item, medicationName: 'Amoxicilina forte', concentration: null, doseAmount: 1.5 }],
    });
  });

  it.each([
    [undefined, M.itemsRequired],
    [[], M.itemsRequired],
    ['texto', M.itemsInvalid],
    [Array.from({ length: 21 }, () => item), M.itemsLimit],
  ])('rechaza el listado de medicamentos %#', (items, message) => {
    expect(errorOf(() => validatePrescription({ items })).message).toBe(message);
  });

  it.each([
    ['medicationName', '', M.nameRequired],
    ['medicationName', 'A', M.nameLength],
    ['medicationName', 'A'.repeat(101), M.nameLength],
    ['presentation', ' ', M.presentationRequired],
    ['presentation', 'P'.repeat(61), M.presentationLength],
    ['concentration', 'C'.repeat(51), M.concentrationLength],
    ['doseAmount', '', M.doseRequired],
    ['doseAmount', 0, M.doseInvalid],
    ['doseAmount', '-2', M.doseInvalid],
    ['doseAmount', '1.234', M.doseInvalid],
    ['doseAmount', 'dos', M.doseInvalid],
    ['doseUnit', 'LITRO', M.doseUnitRequired],
    ['route', undefined, M.routeRequired],
    ['frequency', '', M.frequencyRequired],
    ['frequency', 'F'.repeat(61), M.frequencyLength],
    ['duration', '', M.durationRequired],
    ['duration', 'D'.repeat(61), M.durationLength],
  ])('rechaza %s = %j con su mensaje e indica el campo', (field, value, message) => {
    const error = errorOf(() => validatePrescription({ items: [item, { ...item, [field]: value }] }));
    expect(error.message).toBe(message);
    expect(error.statusCode).toBe(400);
    expect(error.errors).toEqual([`items.1.${field}`]);
  });

  it('limita indicaciones generales y observaciones a 100 caracteres', () => {
    expect(validatePrescription({ items: [item], generalIndications: 'I'.repeat(100) }).generalIndications).toHaveLength(100);
    expect(errorOf(() => validatePrescription({ items: [item], generalIndications: 'I'.repeat(101) })).message).toBe(
      M.indicationsLength,
    );
    expect(errorOf(() => validatePrescription({ items: [item], observations: 'O'.repeat(101) })).message).toBe(
      M.observationsLength,
    );
  });
});

describe('parseDoseAmount', () => {
  it('acepta números con coma o punto y hasta 2 decimales', () => {
    expect(parseDoseAmount('2,25')).toBe(2.25);
    expect(parseDoseAmount(0.5)).toBe(0.5);
    expect(parseDoseAmount(null)).toBeNull();
    expect(parseDoseAmount('1000000')).toBeNaN();
  });
});

describe('clinicDateTime', () => {
  it('muestra la fecha y hora de la clínica en DD-MM-AAAA HH:mm', () => {
    expect(clinicDateTime(new Date('2026-12-17T15:05:00.000Z'))).toBe('17-12-2026 10:05');
  });
});
