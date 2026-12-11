import { describe, expect, it } from 'vitest';
import {
  CLINIC_SERVICE_MESSAGES as M,
  EMPTY_CLINIC_SERVICE_FORM,
  mapApiErrorsToFields,
  validateClinicServiceForm,
} from './clinic-service-form-schema';

const form = { ...EMPTY_CLINIC_SERVICE_FORM, nombre: 'Control postoperatorio', descripcion: 'Revisión de la herida' };

describe('validateClinicServiceForm', () => {
  it('devuelve los datos listos para enviar, con 30 minutos por defecto', () => {
    expect(validateClinicServiceForm({ ...form, nombre: '  Control   postoperatorio ' })).toMatchObject({
      valid: true,
      value: { nombre: 'Control postoperatorio', descripcion: 'Revisión de la herida', duracionMaximaMin: 30 },
    });
  });

  it('pide nombre y descripción cuando están vacíos o con solo espacios', () => {
    expect(validateClinicServiceForm({ ...form, nombre: '   ', descripcion: '' }).errors).toEqual({
      nombre: M.nombreRequired,
      descripcion: M.descripcionRequired,
    });
  });

  it('acepta 500 caracteres de descripción y rechaza 501', () => {
    expect(validateClinicServiceForm({ ...form, descripcion: 'a'.repeat(500) }).valid).toBe(true);
    expect(validateClinicServiceForm({ ...form, descripcion: 'a'.repeat(501) }).errors.descripcion)
      .toBe('La descripción no puede superar 500 caracteres');
  });
});

describe('mapApiErrorsToFields', () => {
  it('ubica el nombre repetido debajo del campo Nombre', () => {
    expect(mapApiErrorsToFields([M.duplicated])).toEqual({ nombre: M.duplicated });
    expect(mapApiErrorsToFields(['No tiene permisos para realizar esta acción'])).toEqual({});
  });
});
