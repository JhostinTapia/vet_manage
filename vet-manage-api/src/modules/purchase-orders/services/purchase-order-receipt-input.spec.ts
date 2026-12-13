import { describe, expect, it } from 'vitest';
import {
  PURCHASE_ORDER_RECEIPT_MESSAGES as M,
  validatePurchaseOrderReceiptInput,
} from './purchase-order-receipt-input.js';

const ITEM_A = '123e4567-e89b-12d3-a456-426614174001';
const ITEM_B = '123e4567-e89b-12d3-a456-426614174002';

const valid = () => ({
  items: [
    { purchaseOrderItemId: ITEM_A, quantity: 4, batchCode: 'L-2026-001', expirationDate: '2027-06-30' },
    { purchaseOrderItemId: ITEM_B, quantity: '3', batchCode: 'L-2026-002', expirationDate: '2027-01-15' },
  ],
});

describe('validatePurchaseOrderReceiptInput (HU-28)', () => {
  it('acepta una recepción válida y normaliza la cantidad y la fecha', () => {
    const result = validatePurchaseOrderReceiptInput(valid());

    expect(result.valid).toBe(true);
    expect(result.value?.lines).toEqual([
      {
        purchaseOrderItemId: ITEM_A,
        quantity: 4,
        batchCode: 'L-2026-001',
        expirationDate: new Date('2027-06-30T00:00:00.000Z'),
      },
      {
        purchaseOrderItemId: ITEM_B,
        quantity: 3,
        batchCode: 'L-2026-002',
        expirationDate: new Date('2027-01-15T00:00:00.000Z'),
      },
    ]);
  });

  it('exige al menos un producto recibido', () => {
    for (const items of [undefined, [], 'texto']) {
      expect(validatePurchaseOrderReceiptInput({ items }).errors).toEqual([M.itemsRequired]);
    }
  });

  it('exige seleccionar un producto de la orden y no permite repetirlo', () => {
    const missing = validatePurchaseOrderReceiptInput({
      items: [{ quantity: 1, batchCode: 'L-1', expirationDate: '2027-01-01' }],
    });
    expect(missing.errors).toEqual([M.itemRequired(1)]);

    const duplicated = validatePurchaseOrderReceiptInput({
      items: [valid().items[0], valid().items[0]],
    });
    expect(duplicated.errors).toEqual([M.itemDuplicated(2)]);
  });

  it('rechaza cantidades vacías, cero, negativas, decimales o con letras', () => {
    for (const quantity of [undefined, '', 0, '0', -5, 2.5, '2.5', 'abc', true]) {
      const result = validatePurchaseOrderReceiptInput({
        items: [{ purchaseOrderItemId: ITEM_A, quantity, batchCode: 'L-1', expirationDate: '2027-01-01' }],
      });
      expect(result.errors, String(quantity)).toEqual([M.quantityInvalid(1)]);
    }
  });

  it('exige el código del lote y su longitud máxima', () => {
    const missing = validatePurchaseOrderReceiptInput({
      items: [{ purchaseOrderItemId: ITEM_A, quantity: 1, expirationDate: '2027-01-01' }],
    });
    expect(missing.errors).toEqual([M.batchCodeRequired(1)]);

    const tooLong = validatePurchaseOrderReceiptInput({
      items: [{ purchaseOrderItemId: ITEM_A, quantity: 1, batchCode: 'L'.repeat(51), expirationDate: '2027-01-01' }],
    });
    expect(tooLong.errors).toEqual([M.batchCodeTooLong(1)]);
  });

  it('exige una fecha de caducidad real', () => {
    for (const expirationDate of [undefined, '', '2027-02-30', '30/06/2027']) {
      const result = validatePurchaseOrderReceiptInput({
        items: [{ purchaseOrderItemId: ITEM_A, quantity: 1, batchCode: 'L-1', expirationDate }],
      });
      expect(result.errors, String(expirationDate)).toEqual([
        expirationDate ? M.expirationInvalid(1) : M.expirationRequired(1),
      ]);
    }
  });

  it('informa todos los datos por corregir a la vez', () => {
    const result = validatePurchaseOrderReceiptInput({
      items: [
        { purchaseOrderItemId: ITEM_A, quantity: 0, batchCode: '', expirationDate: '' },
        { purchaseOrderItemId: ITEM_B, quantity: 1, batchCode: 'L-2', expirationDate: '2027-01-01' },
      ],
    });
    expect(result.errors).toEqual([
      M.quantityInvalid(1),
      M.batchCodeRequired(1),
      M.expirationRequired(1),
    ]);
  });

  it('formatea el mensaje de cantidad pendiente con singular y plural', () => {
    expect(M.exceedsPending(1, 1)).toContain('queda 1 unidad por recibir');
    expect(M.exceedsPending(2, 5)).toContain('quedan 5 unidades por recibir');
  });
});
