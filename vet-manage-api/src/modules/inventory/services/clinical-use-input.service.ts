import type { RegisterClinicalUseDto } from '../dtos/register-clinical-use.dto.js';

export const CLINICAL_USE_MESSAGES = {
  appointmentRequired: 'Debe seleccionar una consulta',
  productRequired: 'Debe seleccionar un producto',
  quantityInvalid: 'La cantidad utilizada debe ser un número entero mayor que cero',
  suppliesEmpty: 'Agregue al menos un insumo',
  supplyUnavailable: 'El insumo no se encuentra disponible en la farmacia',
  supplyQuantityInvalid: 'Ingrese una cantidad mayor a cero',
} as const;

type ValidClinicalUse = {
  appointmentId: string;
  productId: string;
  quantity: number;
};
export type ClinicalSupplyItemInput = { productId: string; quantity: number };
export type ValidClinicalSupplies = {
  appointmentId: string;
  items: ClinicalSupplyItemInput[];
};
type ClinicalUseErrors = Record<string, string>;
type ClinicalUseValidation = { valid: true; value: ValidClinicalUse; errors: Record<string, never> } | { valid: false; value: null; errors: ClinicalUseErrors };
type ClinicalSuppliesValidation = { valid: true; value: ValidClinicalSupplies; errors: Record<string, never> } | { valid: false; value: null; errors: ClinicalUseErrors };

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function validateClinicalUseInput(input: RegisterClinicalUseDto): ClinicalUseValidation {
  const errors: ClinicalUseErrors = {};
  const appointmentId = typeof input.appointmentId === 'string' ? input.appointmentId.trim() : '';
  const productId = typeof input.productId === 'string' ? input.productId.trim() : '';
  const rawQuantity = typeof input.quantity === 'string' ? input.quantity.trim() : input.quantity;
  const quantity = typeof rawQuantity === 'string' && /^\d+$/.test(rawQuantity) ? Number(rawQuantity) : rawQuantity;

  if (!UUID_PATTERN.test(appointmentId)) errors.appointmentId = CLINICAL_USE_MESSAGES.appointmentRequired;
  if (!UUID_PATTERN.test(productId)) errors.productId = CLINICAL_USE_MESSAGES.productRequired;
  if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity <= 0 || quantity > 2_147_483_647) {
    errors.quantity = CLINICAL_USE_MESSAGES.quantityInvalid;
  }

  if (Object.keys(errors).length > 0 || typeof quantity !== 'number') return { valid: false, value: null, errors };
  return {
    valid: true,
    value: { appointmentId, productId, quantity },
    errors: {},
  };
}

export function validateClinicalSuppliesInput(input: RegisterClinicalUseDto): ClinicalSuppliesValidation {
  const errors: ClinicalUseErrors = {};
  const appointmentId = typeof input.appointmentId === 'string' ? input.appointmentId.trim() : '';
  if (!UUID_PATTERN.test(appointmentId)) errors.appointmentId = CLINICAL_USE_MESSAGES.appointmentRequired;

  if (!Array.isArray(input.items) || input.items.length === 0) {
    errors.items = CLINICAL_USE_MESSAGES.suppliesEmpty;
    return { valid: false, value: null, errors };
  }

  const combined = new Map<string, number>();
  input.items.forEach((item, index) => {
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      errors.items = CLINICAL_USE_MESSAGES.supplyUnavailable;
      return;
    }

    const raw = item as Record<string, unknown>;
    const productId = typeof raw.productId === 'string' ? raw.productId.trim() : '';
    const rawQuantity = typeof raw.quantity === 'string' ? raw.quantity.trim() : raw.quantity;
    const quantity = typeof rawQuantity === 'string' && /^\d+$/.test(rawQuantity) ? Number(rawQuantity) : rawQuantity;

    if (!UUID_PATTERN.test(productId)) errors[`items.${index}.productId`] = CLINICAL_USE_MESSAGES.supplyUnavailable;
    if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity <= 0 || quantity > 2_147_483_647) {
      errors[`items.${index}.quantity`] = CLINICAL_USE_MESSAGES.supplyQuantityInvalid;
    }
    if (UUID_PATTERN.test(productId) && typeof quantity === 'number' && Number.isInteger(quantity) && quantity > 0) {
      const total = (combined.get(productId) ?? 0) + quantity;
      if (total > 2_147_483_647) {
        errors[`items.${index}.quantity`] = CLINICAL_USE_MESSAGES.supplyQuantityInvalid;
      } else {
        combined.set(productId, total);
      }
    }
  });

  if (Object.keys(errors).length > 0) return { valid: false, value: null, errors };
  return {
    valid: true,
    value: {
      appointmentId,
      items: [...combined].map(([productId, quantity]) => ({
        productId,
        quantity,
      })),
    },
    errors: {},
  };
}
