import { describe, expect, it } from 'vitest';
import { formatPatientAge } from './patient-age';

describe('formatPatientAge', () => {
  const ref = new Date('2026-12-18T12:00:00.000Z');

  it('calcula años cuando tiene 12 meses o más', () => {
    expect(formatPatientAge('10-05-2023', ref)).toBe('3 años');
    expect(formatPatientAge('18-12-2025', ref)).toBe('1 año');
  });

  it('calcula meses cuando tiene menos de un año', () => {
    expect(formatPatientAge('10-06-2026', ref)).toBe('6 meses');
    expect(formatPatientAge('10-11-2026', ref)).toBe('1 mes');
  });

  it('devuelve "< 1 mes" cuando nació hace menos de un mes y "—" si es inválida', () => {
    expect(formatPatientAge('05-12-2026', ref)).toBe('< 1 mes');
    expect(formatPatientAge('fecha-invalida', ref)).toBe('—');
  });
});
