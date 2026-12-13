import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../infrastructure/api/http-client';
import {
  RECEIPT_MESSAGES as M,
  buildReceiptInput,
  hasReceiptErrors,
  receiptApiErrors,
  validateReceiptDraft,
  type PurchaseOrderReceiptDraft,
} from './purchase-order-receipt';

const draft = (overrides: Partial<PurchaseOrderReceiptDraft['lines'][number]>[] = []): PurchaseOrderReceiptDraft => ({
  lines: [
    { key: 'a', purchaseOrderItemId: 'item-a', pendingQuantity: 6, quantity: '4', batchCode: 'L-1', expirationDate: '2027-06-30', ...overrides[0] },
    { key: 'b', purchaseOrderItemId: 'item-b', pendingQuantity: 3, quantity: '', batchCode: '', expirationDate: '', ...overrides[1] },
  ],
});

describe('purchase-order-receipt schema (HU-28)', () => {
  it('valida solo las líneas con cantidad y arma el cuerpo de la API', () => {
    expect(hasReceiptErrors(validateReceiptDraft(draft()))).toBe(false);
    expect(buildReceiptInput(draft())).toEqual({
      items: [{ purchaseOrderItemId: 'item-a', quantity: 4, batchCode: 'L-1', expirationDate: '2027-06-30' }],
    });
  });

  it('exige al menos un producto recibido', () => {
    expect(validateReceiptDraft(draft([{ quantity: '' }, { quantity: '' }]))).toEqual({
      items: M.itemsRequired,
      lines: {},
    });
  });

  it('rechaza cantidades no positivas y superiores a lo pendiente, indicando lo pendiente', () => {
    for (const quantity of ['0', '-2', '2.5', 'abc']) {
      expect(validateReceiptDraft(draft([{ quantity }])).lines.a.quantity, quantity)
        .toBe(M.quantityInvalid);
    }
    expect(validateReceiptDraft(draft([{ quantity: '7' }])).lines.a.quantity)
      .toBe('La cantidad recibida supera lo pendiente (quedan 6 unidades por recibir)');
  });

  it('exige código de lote y fecha de caducidad válidos', () => {
    expect(validateReceiptDraft(draft([{ batchCode: '', expirationDate: '' }])).lines.a).toEqual({
      batchCode: M.batchCodeRequired,
      expirationDate: M.expirationRequired,
    });
    expect(validateReceiptDraft(draft([{ batchCode: 'L'.repeat(51), expirationDate: '2027-02-30' }])).lines.a).toEqual({
      batchCode: M.batchCodeTooLong,
      expirationDate: M.expirationInvalid,
    });
  });

  it('ubica los errores de la API en la línea enviada correspondiente', () => {
    const cause = new ApiError('Revisa los datos de la recepción', 400, {
      errors: [
        'Producto 1: la cantidad recibida supera lo pendiente (quedan 2 unidades por recibir)',
        'Producto 2: debe ingresar el código del lote',
      ],
    });
    const withTwoLines = draft([
      { quantity: '4' },
      { quantity: '2', batchCode: '', expirationDate: '2027-01-01' },
    ]);
    expect(receiptApiErrors(cause, withTwoLines)).toEqual({
      lines: {
        a: { quantity: 'La cantidad recibida supera lo pendiente (quedan 2 unidades por recibir)' },
        b: { batchCode: 'Debe ingresar el código del lote' },
      },
    });
  });
});
