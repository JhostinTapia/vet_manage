import type { PromotionDraft, ProductBatch } from '../types';

export const PROMOTION_FORM_MESSAGES = {
  batchRequired: 'Debe seleccionar un lote',
  percentageRequired: 'Debe ingresar el porcentaje de descuento',
  percentageInvalid: 'Ingresa un porcentaje válido con hasta dos decimales',
  percentageRange: 'El descuento debe ser mayor que 0 % y menor que 100 %',
  startRequired: 'Debe ingresar la fecha de inicio',
  startInvalid: 'La fecha de inicio no es válida',
  endRequired: 'Debe ingresar la fecha de finalización',
  endInvalid: 'La fecha de finalización no es válida',
  endBeforeStart: 'La fecha de finalización no puede ser anterior a la fecha de inicio',
  endAfterExpiry: 'La promoción no puede finalizar después de la fecha de caducidad del lote',
} as const;

export type PromotionFormValues = Omit<PromotionDraft, 'batchId'> & { batchId: string };
export type PromotionField = keyof PromotionFormValues;
export type PromotionFieldErrors = Partial<Record<PromotionField, string>>;

export type PromotionValidation =
  | { valid: true; value: PromotionDraft; errors: Record<string, never> }
  | { valid: false; value: null; errors: PromotionFieldErrors };

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const PERCENTAGE_PATTERN = /^[+-]?\d+(?:\.\d{1,2})?$/;

function isRealDate(value: string) {
  const match = DATE_PATTERN.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function validatePromotionDraft(
  input: PromotionFormValues,
  batch?: Pick<ProductBatch, 'expirationDate'> | null,
): PromotionValidation {
  const errors: PromotionFieldErrors = {};
  const percentage = input.percentage.trim();
  const startDate = input.startDate.trim();
  const endDate = input.endDate.trim();

  if (!input.batchId) errors.batchId = PROMOTION_FORM_MESSAGES.batchRequired;
  if (!percentage) errors.percentage = PROMOTION_FORM_MESSAGES.percentageRequired;
  else if (!PERCENTAGE_PATTERN.test(percentage)) errors.percentage = PROMOTION_FORM_MESSAGES.percentageInvalid;
  else {
    const numericPercentage = Number(percentage);
    if (!Number.isFinite(numericPercentage) || numericPercentage <= 0 || numericPercentage >= 100) {
      errors.percentage = PROMOTION_FORM_MESSAGES.percentageRange;
    }
  }

  if (!startDate) errors.startDate = PROMOTION_FORM_MESSAGES.startRequired;
  else if (!isRealDate(startDate)) errors.startDate = PROMOTION_FORM_MESSAGES.startInvalid;

  if (!endDate) errors.endDate = PROMOTION_FORM_MESSAGES.endRequired;
  else if (!isRealDate(endDate)) errors.endDate = PROMOTION_FORM_MESSAGES.endInvalid;

  if (!errors.startDate && !errors.endDate) {
    if (endDate < startDate) errors.endDate = PROMOTION_FORM_MESSAGES.endBeforeStart;
    else if (batch && endDate > batch.expirationDate) errors.endDate = PROMOTION_FORM_MESSAGES.endAfterExpiry;
  }

  if (Object.keys(errors).length > 0) return { valid: false, value: null, errors };
  return {
    valid: true,
    value: { batchId: input.batchId, percentage, startDate, endDate },
    errors: {},
  };
}

export function mapPromotionApiErrors(messages: readonly string[]): PromotionFieldErrors {
  const errors: PromotionFieldErrors = {};
  for (const message of messages) {
    const normalized = message.toLowerCase();
    if (normalized.includes('lote')) errors.batchId = message;
    else if (normalized.includes('porcentaje') || normalized.includes('descuento')) errors.percentage = message;
    else if (normalized.includes('fecha de inicio')) errors.startDate = message;
    else if (normalized.includes('fecha de finalización') || normalized.includes('fecha de finalizacion')) errors.endDate = message;
  }
  return errors;
}
