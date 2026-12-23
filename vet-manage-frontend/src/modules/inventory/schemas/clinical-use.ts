import type { ClinicalSupplyDraft, ClinicalUseDraft } from '../types';

export type ClinicalUseFormInput = { appointmentId: string; productId: string; quantity: string };
export type ClinicalUseFieldErrors = Partial<Record<keyof ClinicalUseFormInput, string>>;
export type ClinicalSuppliesFormInput = {
  appointmentId: string;
  items: Array<{ productId: string; quantity: string }>;
};
export type ClinicalSuppliesFieldErrors = {
  appointmentId?: string;
  items?: string;
  lines?: Array<{ productId?: string; quantity?: string }>;
};

type ClinicalUseValidation =
  | { valid: true; value: ClinicalUseDraft }
  | { valid: false; errors: ClinicalUseFieldErrors };

// Mismos mensajes que la API (HU-07). Las existencias las comprueba el servidor al elegir el lote.
export function validateClinicalUseDraft(draft: ClinicalUseFormInput): ClinicalUseValidation {
  const errors: ClinicalUseFieldErrors = {};
  const rawQuantity = draft.quantity.trim();
  const quantity = Number(rawQuantity);
  if (!draft.appointmentId) errors.appointmentId = 'Debe seleccionar una consulta';
  if (!draft.productId) errors.productId = 'Debe seleccionar un producto';
  if (!/^\d+$/.test(rawQuantity) || quantity <= 0 || quantity > 2_147_483_647) {
    errors.quantity = 'La cantidad utilizada debe ser un número entero mayor que cero';
  }
  if (Object.keys(errors).length > 0) return { valid: false, errors };
  return { valid: true, value: { appointmentId: draft.appointmentId, productId: draft.productId, quantity } };
}

export function validateClinicalSuppliesDraft(draft: ClinicalSuppliesFormInput): { valid: true; value: ClinicalSupplyDraft } | { valid: false; errors: ClinicalSuppliesFieldErrors } {
  const errors: ClinicalSuppliesFieldErrors = {};
  const lines: NonNullable<ClinicalSuppliesFieldErrors['lines']> = draft.items.map(() => ({}));
  if (!draft.appointmentId) errors.appointmentId = 'Seleccione una atención o procedimiento en curso';
  if (draft.items.length === 0) errors.items = 'Agregue al menos un insumo';

  draft.items.forEach((item, index) => {
    if (!item.productId) lines[index].productId = 'Seleccione un insumo disponible';
    const rawQuantity = item.quantity.trim();
    const quantity = Number(rawQuantity);
    if (!/^\d+$/.test(rawQuantity) || quantity <= 0 || quantity > 2_147_483_647) {
      lines[index].quantity = 'Ingrese una cantidad mayor a cero';
    }
  });

  if (lines.some(({ productId, quantity }) => productId || quantity)) errors.lines = lines;
  if (errors.appointmentId || errors.items || errors.lines) return { valid: false, errors };
  return {
    valid: true,
    value: {
      appointmentId: draft.appointmentId,
      items: draft.items.map(({ productId, quantity }) => ({
        productId,
        quantity: Number(quantity),
      })),
    },
  };
}

const dateFormat = new Intl.DateTimeFormat('es-EC', {
  timeZone: 'America/Guayaquil', dateStyle: 'short', timeStyle: 'short', hourCycle: 'h23',
});

export function formatConsultationDate(value: string) {
  return dateFormat.format(new Date(value));
}
