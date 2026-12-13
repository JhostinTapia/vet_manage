import { randomUUID } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { parseSaleReturn, requireConfirmedSale } from './sale-return-input.js';

const valid = {
  saleId: randomUUID(), saleDetailId: randomUUID(), quantity: 1,
  reason: ' Producto no utilizado ', condition: 'Apto para venta',
};

describe('HU-18a · datos de una devolución', () => {
  it('conserva el motivo y el estado seleccionados', () => {
    expect(parseSaleReturn(valid)).toEqual({ ...valid, reason: 'Producto no utilizado' });
  });

  it.each([0, -2, 1.5, 'abc', null, true, 2147483648])('rechaza la cantidad %s', quantity => {
    expect(() => parseSaleReturn({ ...valid, quantity })).toThrow('La cantidad debe ser un número entero mayor que cero');
  });

  it.each([
    ['saleId', 'desconocida', 'Debe seleccionar una venta confirmada'],
    ['saleDetailId', '', 'Debe seleccionar el producto y el lote de la venta'],
    ['reason', '   ', 'Debe indicar el motivo de la devolución'],
    ['condition', 'desconocido', 'Debe seleccionar el estado del producto'],
  ])('valida %s', (field, value, message) => {
    expect(() => parseSaleReturn({ ...valid, [field]: value })).toThrow(message);
  });

  it('identifica juntos los campos pendientes', () => {
    expect(() => parseSaleReturn({})).toThrow(expect.objectContaining({
      errors: expect.arrayContaining([
        'Debe seleccionar una venta confirmada', 'Debe seleccionar el producto y el lote de la venta',
        'La cantidad debe ser un número entero mayor que cero', 'Debe indicar el motivo de la devolución',
        'Debe seleccionar el estado del producto',
      ]),
    }));
  });

  it.each([undefined, 'PENDING', 'REJECTED'])('exige una venta pagada ante el estado %s', status => {
    expect(() => requireConfirmedSale(status)).toThrow('Debe seleccionar una venta confirmada');
  });
});
