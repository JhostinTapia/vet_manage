import { describe, expect, it } from 'vitest';
import { PROMOTION_FORM_MESSAGES, validatePromotionDraft, type PromotionFormValues } from './promotion';
import type { ProductBatch } from '../types';

const batch: ProductBatch = {
  id: 'batch-1', code: 'L-001', expirationDate: '2026-11-30', availableQuantity: 10,
  expirationStatus: 'NOT_EXPIRED',
};

function validDraft(overrides: Partial<PromotionFormValues> = {}): PromotionFormValues {
  return {
    batchId: batch.id,
    percentage: '10',
    startDate: '2026-11-01',
    endDate: '2026-11-20',
    ...overrides,
  };
}

describe('validatePromotionDraft (HU-13)', () => {
  it('escenario 1: valida y conserva como cadenas las fechas de calendario', () => {
    expect(validatePromotionDraft(validDraft(), batch)).toEqual({
      valid: true,
      value: { batchId: 'batch-1', percentage: '10', startDate: '2026-11-01', endDate: '2026-11-20' },
      errors: {},
    });
  });

  it.each(['0', '100', '-5', '105'])(
    'escenario 2: rechaza el descuento %s con el mensaje oficial',
    (percentage) => {
      expect(validatePromotionDraft(validDraft({ percentage }), batch)).toMatchObject({
        valid: false,
        errors: { percentage: 'El descuento debe ser mayor que 0 % y menor que 100 %' },
      });
    },
  );

  it('acepta los límites decimales válidos del backend y rechaza más de dos decimales', () => {
    for (const percentage of ['0.01', '99.99']) {
      expect(validatePromotionDraft(validDraft({ percentage }), batch).valid).toBe(true);
    }
    expect(validatePromotionDraft(validDraft({ percentage: '10.001' }), batch)).toMatchObject({
      valid: false,
      errors: { percentage: PROMOTION_FORM_MESSAGES.percentageInvalid },
    });
  });

  it('escenario 3: rechaza fin posterior a la caducidad', () => {
    expect(validatePromotionDraft(validDraft({ startDate: '2026-11-20', endDate: '2026-12-01' }), batch)).toMatchObject({
      valid: false,
      errors: { endDate: 'La promoción no puede finalizar después de la fecha de caducidad del lote' },
    });
  });

  it('escenario 4: rechaza finalización anterior al inicio', () => {
    expect(validatePromotionDraft(validDraft({ startDate: '2026-11-20', endDate: '2026-11-15' }), batch)).toMatchObject({
      valid: false,
      errors: { endDate: 'La fecha de finalización no puede ser anterior a la fecha de inicio' },
    });
  });

  it('escenario 6: identifica por separado cada campo obligatorio pendiente', () => {
    const missingCases: Array<[keyof PromotionFormValues, string]> = [
      ['batchId', 'Debe seleccionar un lote'],
      ['percentage', 'Debe ingresar el porcentaje de descuento'],
      ['startDate', 'Debe ingresar la fecha de inicio'],
      ['endDate', 'Debe ingresar la fecha de finalización'],
    ];
    for (const [field, message] of missingCases) {
      expect(validatePromotionDraft(validDraft({ [field]: '' }), batch)).toMatchObject({
        valid: false,
        errors: { [field]: message },
      });
    }
    expect(validatePromotionDraft(validDraft({ batchId: '', percentage: '', startDate: '', endDate: '' }), batch)).toMatchObject({
      valid: false,
      errors: {
        batchId: 'Debe seleccionar un lote',
        percentage: 'Debe ingresar el porcentaje de descuento',
        startDate: 'Debe ingresar la fecha de inicio',
        endDate: 'Debe ingresar la fecha de finalización',
      },
    });
  });

  it('rechaza fechas de calendario inválidas sin convertirlas a la zona local', () => {
    expect(validatePromotionDraft(validDraft({ startDate: '2026-02-30' }), batch)).toMatchObject({
      valid: false,
      errors: { startDate: 'La fecha de inicio no es válida' },
    });
  });

  it('permite inicio igual a fin y finalización igual a caducidad', () => {
    expect(validatePromotionDraft(validDraft({ startDate: '2026-11-20', endDate: '2026-11-20' }), batch).valid).toBe(true);
    expect(validatePromotionDraft(validDraft({ endDate: '2026-11-30' }), batch).valid).toBe(true);
  });

  it('no aplica reglas de stock, caducidad actual ni ventana de 30 días basadas en un reloj del navegador', () => {
    const expiredEmptyBatch: ProductBatch = {
      ...batch, expirationDate: '2026-10-31', availableQuantity: 0, expirationStatus: 'EXPIRED',
    };
    expect(validatePromotionDraft(validDraft({ startDate: '2026-10-20', endDate: '2026-10-31' }), expiredEmptyBatch).valid).toBe(true);
    // Eligibility, current stock and the authoritative clock are revalidated by the API at submit time.
  });
});
