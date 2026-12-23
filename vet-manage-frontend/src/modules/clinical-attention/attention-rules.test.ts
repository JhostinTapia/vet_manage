import { describe, expect, it } from 'vitest';
import {
  appointmentStatusLabel,
  ATTENTION_MESSAGES,
  countWords,
  diagnosisError,
  observationsError,
  reasonError,
  validateAttentionFields,
} from './attention-rules';

describe('attention-rules', () => {
  it('cuenta palabras ignorando espacios múltiples', () => {
    expect(countWords('')).toBe(0);
    expect(countWords('   ')).toBe(0);
    expect(countWords('Temperatura   39.1 °C. Hidratada.')).toBe(4);
  });

  it('valida razón de cita obligatoria y límites 10..200', () => {
    expect(reasonError('')).toBe(ATTENTION_MESSAGES.reasonRequired);
    expect(reasonError('Corto')).toBe(ATTENTION_MESSAGES.reasonTooShort);
    expect(reasonError('a'.repeat(201))).toBe(ATTENTION_MESSAGES.reasonLength);
    expect(reasonError('Vómitos y decaimiento desde ayer')).toBe('');
  });

  it('valida diagnóstico obligatorio y máximo 700 caracteres', () => {
    expect(diagnosisError('   ')).toBe(ATTENTION_MESSAGES.diagnosisRequired);
    expect(diagnosisError('x'.repeat(701))).toBe(ATTENTION_MESSAGES.diagnosisLength);
    expect(diagnosisError('Gastroenteritis aguda probable')).toBe('');
  });

  it('valida observaciones opcionales (máx. 100 palabras y 200 caracteres)', () => {
    expect(observationsError('')).toBe('');
    expect(observationsError('Sin novedad relevante')).toBe('');
    expect(observationsError('x'.repeat(201))).toBe(ATTENTION_MESSAGES.observationsWords);
    expect(observationsError(Array(101).fill('a').join(' '))).toBe(ATTENTION_MESSAGES.observationsWords);
  });

  it('combina validaciones y traduce estados de cita', () => {
    const errors = validateAttentionFields({
      reasonForVisit: '',
      diagnosis: '',
      observations: '',
    });
    expect(errors.reasonForVisit).toBe(ATTENTION_MESSAGES.reasonRequired);
    expect(errors.diagnosis).toBe(ATTENTION_MESSAGES.diagnosisRequired);
    expect(errors.observations).toBe('');
    expect(appointmentStatusLabel('EN_CURSO')).toBe('En curso');
    expect(appointmentStatusLabel('FINALIZADA')).toBe('Finalizada');
  });
});
