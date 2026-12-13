import type { ReturnableSaleItem, SaleReturnDraft } from '../types';

export type SaleReturnFields = {
  saleDetailId: string;
  quantity: string;
  reason: string;
  condition: string;
};

type FieldErrors = Partial<Record<keyof SaleReturnFields, string>>;

export function validateSaleReturn(
  saleId: string, fields: SaleReturnFields, line: ReturnableSaleItem | undefined,
): { valid: true; draft: SaleReturnDraft } | { valid: false; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const quantityText = fields.quantity.trim();
  const quantity = Number(quantityText);
  const reason = fields.reason.trim();
  const { condition } = fields;
  if (!line || fields.saleDetailId !== line.saleDetailId) errors.saleDetailId = 'Debe seleccionar el producto y el lote de la venta';
  if (!/^\d+$/.test(quantityText) || quantity < 1 || quantity > 2_147_483_647) {
    errors.quantity = 'La cantidad debe ser un número entero mayor que cero';
  } else if (line?.remainingQuantity === 0) {
    errors.quantity = 'No existen unidades pendientes de devolución';
  } else if (line && quantity > line.remainingQuantity) {
    errors.quantity = 'La cantidad supera las unidades pendientes de devolución';
  }
  if (!reason) errors.reason = 'Debe indicar el motivo de la devolución';
  if (condition !== 'Apto para venta' && condition !== 'No apto para venta') {
    errors.condition = 'Debe seleccionar el estado del producto';
    return { valid: false, errors };
  }
  if (Object.keys(errors).length) return { valid: false, errors };
  return { valid: true, draft: { saleId, saleDetailId: fields.saleDetailId, quantity, reason, condition } };
}
