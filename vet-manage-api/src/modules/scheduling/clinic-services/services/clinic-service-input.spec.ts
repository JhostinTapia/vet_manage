import { describe, expect, it } from 'vitest';
import { CLINIC_SERVICE_MESSAGES as M, validateClinicServiceInput } from './clinic-service-input.js';

const valid = {
  nombre: 'Control postoperatorio',
  descripcion: 'Revisión de la herida y del estado general después de una cirugía',
};

describe('validateClinicServiceInput', () => {
  it('acepta nombre y descripción, y usa 30 minutos si no se indica la duración', () => {
    expect(validateClinicServiceInput(valid)).toEqual({
      valid: true,
      value: { ...valid, duracionMaximaMin: 30 },
      errors: {},
    });
  });

  it('quita espacios sobrantes del nombre y de la descripción', () => {
    const result = validateClinicServiceInput({ nombre: '  Control   postoperatorio ', descripcion: '  Revisión  ' });
    expect(result.value).toMatchObject({ nombre: 'Control postoperatorio', descripcion: 'Revisión' });
  });

  it.each(['', '   ', undefined, 12])('pide el nombre cuando es %j', (nombre) => {
    expect(validateClinicServiceInput({ ...valid, nombre }).errors).toEqual({ nombre: M.nombreRequired });
  });

  it.each(['', '   ', undefined])('pide la descripción cuando es %j', (descripcion) => {
    expect(validateClinicServiceInput({ ...valid, descripcion }).errors).toEqual({ descripcion: M.descripcionRequired });
  });

  it('acepta 500 caracteres de descripción y rechaza 501', () => {
    expect(validateClinicServiceInput({ ...valid, descripcion: 'a'.repeat(500) }).valid).toBe(true);
    expect(validateClinicServiceInput({ ...valid, descripcion: 'a'.repeat(501) }).errors)
      .toEqual({ descripcion: 'La descripción no puede superar 500 caracteres' });
  });

  it('rechaza un nombre de más de 150 caracteres', () => {
    expect(validateClinicServiceInput({ ...valid, nombre: 'a'.repeat(151) }).errors).toEqual({ nombre: M.nombreTooLong });
  });

  it('acepta duraciones de 30 en 30 hasta 240 y rechaza las demás', () => {
    expect(validateClinicServiceInput({ ...valid, duracionMaximaMin: '60' }).value?.duracionMaximaMin).toBe(60);
    for (const duracionMaximaMin of [0, 45, 270, 'abc']) {
      expect(validateClinicServiceInput({ ...valid, duracionMaximaMin }).errors).toEqual({ duracionMaximaMin: M.duracionInvalid });
    }
  });

  it('devuelve el error de cada campo vacío a la vez', () => {
    expect(validateClinicServiceInput({}).errors).toEqual({ nombre: M.nombreRequired, descripcion: M.descripcionRequired });
  });
});
