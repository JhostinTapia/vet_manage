import { describe, expect, it } from 'vitest';
import {
  dateTimeLabel,
  emptyMedicationForm,
  formatDose,
  PRESCRIPTION_MESSAGES as M,
  toMedicationForm,
  validateMedicationForm,
  type MedicationForm,
  isPrintable,
  prescriptionFileName,
} from './prescription-rules';

const valid: MedicationForm = {
  medicationName: '  Amoxicilina   forte ',
  presentation: 'Tabletas',
  concentration: ' ',
  doseAmount: '1,5',
  doseUnit: 'TABLET',
  route: 'ORAL',
  frequency: 'Cada 12 horas',
  duration: '7 días',
};

describe('validateMedicationForm (HU-34)', () => {
  it('normaliza el medicamento válido', () => {
    expect(validateMedicationForm(valid)).toEqual({
      errors: {},
      value: {
        medicationName: 'Amoxicilina forte',
        presentation: 'Tabletas',
        concentration: null,
        doseAmount: 1.5,
        doseUnit: 'TABLET',
        route: 'ORAL',
        frequency: 'Cada 12 horas',
        duration: '7 días',
      },
    });
  });

  it('marca todos los obligatorios cuando el formulario está vacío', () => {
    expect(validateMedicationForm(emptyMedicationForm)).toEqual({
      value: null,
      errors: {
        medicationName: M.nameRequired,
        presentation: M.presentationRequired,
        doseAmount: M.doseRequired,
        doseUnit: M.doseUnitRequired,
        route: M.routeRequired,
        frequency: M.frequencyRequired,
        duration: M.durationRequired,
      },
    });
  });

  it.each([
    ['medicationName', 'A', M.nameLength],
    ['presentation', 'P'.repeat(61), M.presentationLength],
    ['concentration', 'C'.repeat(51), M.concentrationLength],
    ['doseAmount', '0', M.doseInvalid],
    ['doseAmount', '1.234', M.doseInvalid],
    ['doseAmount', '-1', M.doseInvalid],
    ['frequency', 'F'.repeat(61), M.frequencyLength],
    ['duration', 'D'.repeat(61), M.durationLength],
  ])('rechaza %s = %j', (field, value, message) => {
    const { errors, value: result } = validateMedicationForm({ ...valid, [field]: value });
    expect(result).toBeNull();
    expect(errors).toEqual({ [field]: message });
  });
});

describe('utilidades de la receta', () => {
  it('vuelve a llenar el formulario al editar un medicamento', () => {
    const { value } = validateMedicationForm(valid);
    expect(toMedicationForm(value!)).toMatchObject({ concentration: '', doseAmount: '1.5', doseUnit: 'TABLET' });
  });

  it('muestra la dosis con su unidad y la fecha en DD-MM-AAAA HH:mm', () => {
    expect(formatDose({ doseAmount: 0.5, doseUnit: 'ML' })).toBe('0,5 ml');
    expect(dateTimeLabel(new Date(2026, 11, 17, 9, 5))).toBe('17-12-2026 09:05');
  });
});

describe('PDF de la receta (HU-36)', () => {
  const item = {
    id: 'it-1',
    position: 0,
    medicationName: 'Amoxicilina',
    presentation: 'Tabletas',
    concentration: null,
    doseAmount: 1,
    doseUnit: 'TABLET' as const,
    route: 'ORAL' as const,
    frequency: 'Cada 12 horas',
    duration: '7 días',
  };

  it('solo considera imprimible una receta con medicamentos e instrucciones completas', () => {
    expect(isPrintable([item])).toBe(true);
    expect(isPrintable([])).toBe(false);
    expect(isPrintable([item, { ...item, frequency: ' ' }])).toBe(false);
    expect(isPrintable([{ ...item, doseAmount: 0 }])).toBe(false);
  });

  it('arma el nombre del archivo con el paciente y la fecha de emisión', () => {
    expect(prescriptionFileName('Ñoño Peña', '17-12-2026 10:30')).toBe('receta-nono-pena-17122026.pdf');
    expect(prescriptionFileName('  ', '01-02-2026 08:00')).toBe('receta-paciente-01022026.pdf');
  });
});
