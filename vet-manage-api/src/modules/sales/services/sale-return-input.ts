import { isUUID } from 'class-validator';
import { ApiException } from '../../../common/errors/api-exception.js';
import type { RegisterSaleReturnDto } from '../dtos/register-sale-return.dto.js';

const confirmedSaleMessage = 'Debe seleccionar una venta confirmada';

export function requireConfirmedSale(status: string | undefined) {
  if (status !== 'PAID') throw ApiException.badRequest(confirmedSaleMessage);
}

export function parseSaleReturn(input: RegisterSaleReturnDto) {
  const saleId = typeof input.saleId === 'string' ? input.saleId : '';
  const saleDetailId = typeof input.saleDetailId === 'string' ? input.saleDetailId : '';
  const quantity = typeof input.quantity === 'number' ? input.quantity : NaN;
  const reason = typeof input.reason === 'string' ? input.reason.trim() : '';
  const condition = typeof input.condition === 'string' ? input.condition.trim() : '';
  const errors: string[] = [];

  if (!isUUID(saleId)) errors.push(confirmedSaleMessage);
  if (!isUUID(saleDetailId)) errors.push('Debe seleccionar el producto y el lote de la venta');
  if (!Number.isInteger(quantity) || quantity <= 0 || quantity > 2_147_483_647) {
    errors.push('La cantidad debe ser un número entero mayor que cero');
  }
  if (!reason) errors.push('Debe indicar el motivo de la devolución');
  if (condition !== 'Apto para venta' && condition !== 'No apto para venta') {
    errors.push('Debe seleccionar el estado del producto');
  }
  if (errors.length > 0) throw ApiException.badRequest(errors[0], errors);
  return { saleId, saleDetailId, quantity, reason, condition };
}
