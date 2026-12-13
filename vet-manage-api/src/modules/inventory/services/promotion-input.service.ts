import { Prisma } from '../../../generated/prisma/client.js';

export type PromotionInput = {
  batchId?: unknown;
  percentage?: unknown;
  startDate?: unknown;
  endDate?: unknown;
};

export type ValidPromotionInput = {
  batchId: string;
  percentage: Prisma.Decimal;
  startDate: Date;
  startDateText: string;
  endDate: Date;
  endDateText: string;
};

export type PromotionInputValidation =
  | { valid: true; value: ValidPromotionInput; errors: Record<string, never> }
  | { valid: false; value: null; message: string; errors: string[] };

export const PROMOTION_MESSAGES = {
  requiredFields: 'Completa los campos obligatorios de la promoción',
  batchRequired: 'Lote: es obligatorio',
  batchInvalid: 'Lote: selecciona un lote válido',
  percentageRequired: 'Porcentaje de descuento: es obligatorio',
  percentageInvalid: 'El porcentaje de descuento no es válido',
  percentageRange: 'El descuento debe ser mayor que 0 % y menor que 100 %',
  percentagePrecision: 'El descuento admite hasta dos decimales',
  startRequired: 'Fecha de inicio: es obligatoria',
  startInvalid: 'La fecha de inicio no es válida',
  endRequired: 'Fecha de finalización: es obligatoria',
  endInvalid: 'La fecha de finalización no es válida',
  endBeforeStart: 'La fecha de finalización no puede ser anterior a la fecha de inicio',
} as const;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const DECIMAL_PATTERN = /^[+-]?\d+(?:\.\d+)?$/;

function parseDate(value: unknown): { date: Date; text: string } | null {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  const match = DATE_PATTERN.exec(text);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;

  return { date, text };
}

function parsePercentage(value: unknown): Prisma.Decimal | null {
  const text = typeof value === 'number' && Number.isFinite(value)
    ? String(value)
    : typeof value === 'string'
      ? value.trim()
      : '';
  if (!DECIMAL_PATTERN.test(text)) return null;
  try {
    return new Prisma.Decimal(text);
  } catch {
    return null;
  }
}

export function validatePromotionInput(input: PromotionInput): PromotionInputValidation {
  const errors: string[] = [];
  const batchId = typeof input.batchId === 'string' ? input.batchId.trim() : '';
  if (!batchId) errors.push(PROMOTION_MESSAGES.batchRequired);
  if (input.percentage === undefined || input.percentage === null || (typeof input.percentage === 'string' && input.percentage.trim() === '')) {
    errors.push(PROMOTION_MESSAGES.percentageRequired);
  }
  if (input.startDate === undefined || input.startDate === null || (typeof input.startDate === 'string' && input.startDate.trim() === '')) {
    errors.push(PROMOTION_MESSAGES.startRequired);
  }
  if (input.endDate === undefined || input.endDate === null || (typeof input.endDate === 'string' && input.endDate.trim() === '')) {
    errors.push(PROMOTION_MESSAGES.endRequired);
  }

  if (errors.length > 0) {
    return { valid: false, value: null, message: PROMOTION_MESSAGES.requiredFields, errors };
  }

  if (!UUID_PATTERN.test(batchId)) {
    return { valid: false, value: null, message: PROMOTION_MESSAGES.batchInvalid, errors: [PROMOTION_MESSAGES.batchInvalid] };
  }

  const percentage = parsePercentage(input.percentage);
  if (!percentage) {
    return { valid: false, value: null, message: PROMOTION_MESSAGES.percentageInvalid, errors: [PROMOTION_MESSAGES.percentageInvalid] };
  }
  if (percentage.comparedTo(0) <= 0 || percentage.comparedTo(100) >= 0) {
    return { valid: false, value: null, message: PROMOTION_MESSAGES.percentageRange, errors: [PROMOTION_MESSAGES.percentageRange] };
  }
  if (percentage.decimalPlaces() > 2) {
    return { valid: false, value: null, message: PROMOTION_MESSAGES.percentagePrecision, errors: [PROMOTION_MESSAGES.percentagePrecision] };
  }

  const startDate = parseDate(input.startDate);
  if (!startDate) {
    return { valid: false, value: null, message: PROMOTION_MESSAGES.startInvalid, errors: [PROMOTION_MESSAGES.startInvalid] };
  }
  const endDate = parseDate(input.endDate);
  if (!endDate) {
    return { valid: false, value: null, message: PROMOTION_MESSAGES.endInvalid, errors: [PROMOTION_MESSAGES.endInvalid] };
  }
  if (endDate.text < startDate.text) {
    return { valid: false, value: null, message: PROMOTION_MESSAGES.endBeforeStart, errors: [PROMOTION_MESSAGES.endBeforeStart] };
  }

  return {
    valid: true,
    value: {
      batchId,
      percentage,
      startDate: startDate.date,
      startDateText: startDate.text,
      endDate: endDate.date,
      endDateText: endDate.text,
    },
    errors: {},
  };
}
