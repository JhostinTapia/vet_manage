import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Prisma } from '../../../generated/prisma/client.js';
import { PromotionsService } from './promotions.service.js';

const BATCH_ID = '123e4567-e89b-42d3-a456-426614174000';
const OTHER_BATCH_ID = '123e4567-e89b-42d3-a456-426614174001';

function date(value: string) {
  return new Date(`${value}T00:00:00.000Z`);
}

function createContext(overrides: {
  batch?: Record<string, unknown> | null;
  overlap?: { id: string } | null;
} = {}) {
  const batch = overrides.batch === undefined ? {
    id: BATCH_ID,
    code: 'L-001',
    expirationDate: date('2026-11-30'),
    availableQuantity: 10,
    product: { id: 'product-1', name: 'Alimento para perro', unitPrice: new Prisma.Decimal('20.00') },
  } : overrides.batch;
  const createdPromotions: Array<Record<string, unknown>> = [];
  const tx = {
    $queryRaw: vi.fn().mockResolvedValue(batch ? [{ id: BATCH_ID }] : []),
    batch: { findUnique: vi.fn().mockResolvedValue(batch) },
    promotion: {
      findFirst: vi.fn().mockResolvedValue(overrides.overlap ?? null),
      create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
        const created = { id: 'promotion-1', ...data };
        createdPromotions.push(created);
        return created;
      }),
    },
  };
  const prisma = {
    $transaction: vi.fn(async (callback: (transaction: typeof tx) => Promise<unknown>) => callback(tx)),
    batch: { findUnique: vi.fn().mockResolvedValue(batch ? { id: batch.id } : null) },
    promotion: { findMany: vi.fn().mockResolvedValue([]) },
  };
  return { service: new PromotionsService(prisma as never), prisma, tx, createdPromotions };
}

function validInput(overrides: Record<string, unknown> = {}) {
  return {
    batchId: BATCH_ID,
    percentage: '10',
    startDate: '2026-11-01',
    endDate: '2026-11-20',
    ...overrides,
  };
}

describe('PromotionsService HU-13', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-07T12:00:00.000Z'));
  });

  afterEach(() => vi.useRealTimers());

  it('escenario 1: registra una promoción asociada al lote y calcula precio de referencia', async () => {
    const { service, tx, createdPromotions } = createContext();

    await expect(service.create(validInput())).resolves.toEqual({
      id: 'promotion-1',
      batchId: BATCH_ID,
      percentage: '10',
      startDate: '2026-11-01',
      endDate: '2026-11-20',
      promotionalPrice: '18.00',
    });
    expect(tx.promotion.create).toHaveBeenCalledTimes(1);
    expect(createdPromotions[0]).toMatchObject({ batchId: BATCH_ID, promotionalPrice: new Prisma.Decimal('18.00') });
    expect(tx.batch.findUnique).toHaveBeenCalledTimes(1);
  });

  it.each(['0', '100', '-5', '105'])(
    'escenario 2: rechaza el descuento %s con el mensaje oficial y no crea datos',
    async (percentage) => {
      const { service, tx } = createContext();

      await expect(service.create(validInput({ percentage }))).rejects.toMatchObject({
        statusCode: 400,
        message: 'El descuento debe ser mayor que 0 % y menor que 100 %',
      });
      expect(tx.$queryRaw).not.toHaveBeenCalled();
      expect(tx.promotion.create).not.toHaveBeenCalled();
    },
  );

  it('permite porcentajes válidos cercanos a ambos límites', async () => {
    for (const percentage of ['0.01', '99.99']) {
      const { service, tx } = createContext();
      await service.create(validInput({ percentage }));
      expect(tx.promotion.create).toHaveBeenCalledTimes(1);
    }
  });

  it('escenario 3: rechaza una promoción que termina después de la caducidad', async () => {
    const { service, tx } = createContext();

    await expect(service.create(validInput({ startDate: '2026-11-20', endDate: '2026-12-01' }))).rejects.toMatchObject({
      statusCode: 400,
      message: 'La promoción no puede finalizar después de la fecha de caducidad del lote',
    });
    expect(tx.promotion.create).not.toHaveBeenCalled();
  });

  it('escenario 4: rechaza fecha final anterior a la inicial', async () => {
    const { service, tx } = createContext();

    await expect(service.create(validInput({ startDate: '2026-11-20', endDate: '2026-11-15' }))).rejects.toMatchObject({
      statusCode: 400,
      message: 'La fecha de finalización no puede ser anterior a la fecha de inicio',
    });
    expect(tx.$queryRaw).not.toHaveBeenCalled();
  });

  it('escenario 5: rechaza períodos superpuestos parcialmente, completamente y en una fecha límite', async () => {
    for (const dates of [
      { startDate: '2026-11-15', endDate: '2026-11-25' },
      { startDate: '2026-11-10', endDate: '2026-11-20' },
      { startDate: '2026-11-20', endDate: '2026-11-25' },
    ]) {
      const { service, tx } = createContext({ overlap: { id: 'existing-promotion' } });
      await expect(service.create(validInput(dates))).rejects.toMatchObject({
        statusCode: 409,
        message: 'El lote ya tiene una promoción registrada para ese período',
      });
      expect(tx.promotion.create).not.toHaveBeenCalled();
      expect(tx.promotion.findFirst).toHaveBeenCalledWith({
        where: {
          batchId: BATCH_ID,
          startDate: { lte: date(dates.endDate) },
          endDate: { gte: date(dates.startDate) },
        },
        select: { id: true },
      });
    }
  });

  it('permite períodos consecutivos sin día compartido y el mismo período en otros lotes', async () => {
    const consecutive = createContext();
    await consecutive.service.create(validInput({ startDate: '2026-11-21', endDate: '2026-11-25' }));
    expect(consecutive.tx.promotion.create).toHaveBeenCalledTimes(1);

    const otherBatch = createContext();
    await otherBatch.service.create(validInput({ batchId: OTHER_BATCH_ID }));
    expect(otherBatch.tx.promotion.findFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ batchId: OTHER_BATCH_ID }),
    }));
  });

  it('escenario 6: identifica todos los campos obligatorios omitidos', async () => {
    const { service, tx } = createContext();

    await expect(service.create({})).rejects.toMatchObject({
      statusCode: 400,
      errors: [
        'Lote: es obligatorio',
        'Porcentaje de descuento: es obligatorio',
        'Fecha de inicio: es obligatoria',
        'Fecha de finalización: es obligatoria',
      ],
    });
    expect(tx.$queryRaw).not.toHaveBeenCalled();
  });

  it.each([
    ['batchId', 'Lote: es obligatorio'],
    ['percentage', 'Porcentaje de descuento: es obligatorio'],
    ['startDate', 'Fecha de inicio: es obligatoria'],
    ['endDate', 'Fecha de finalización: es obligatoria'],
  ])('identifica individualmente el campo %s que falta', async (field, expectedError) => {
    const input = validInput();
    delete input[field as keyof typeof input];
    const { service } = createContext();
    await expect(service.create(input)).rejects.toMatchObject({ errors: [expectedError] });
  });

  it('rechaza fechas de calendario inexistentes', async () => {
    const { service, tx } = createContext();
    await expect(service.create(validInput({ startDate: '2026-02-30' }))).rejects.toMatchObject({
      statusCode: 400,
      message: 'La fecha de inicio no es válida',
    });
    expect(tx.$queryRaw).not.toHaveBeenCalled();
  });

  it('permite inicio igual a fin y finalización igual a caducidad', async () => {
    const sameDay = createContext();
    await sameDay.service.create(validInput({ startDate: '2026-11-20', endDate: '2026-11-20' }));
    expect(sameDay.tx.promotion.create).toHaveBeenCalledTimes(1);

    const endsOnExpiry = createContext();
    await endsOnExpiry.service.create(validInput({ startDate: '2026-11-20', endDate: '2026-11-30' }));
    expect(endsOnExpiry.tx.promotion.create).toHaveBeenCalledTimes(1);
  });

  it('escenario 7: rechaza lotes caducados usando la fecha simulada', async () => {
    const { service, tx } = createContext({ batch: {
      id: BATCH_ID, code: 'L-002', expirationDate: date('2026-10-31'), availableQuantity: 10,
      product: { id: 'product-1', name: 'Alimento', unitPrice: new Prisma.Decimal('20.00') },
    } });

    await expect(service.create(validInput())).rejects.toMatchObject({
      statusCode: 400,
      message: 'No se pueden configurar promociones para lotes caducados',
    });
    expect(tx.promotion.create).not.toHaveBeenCalled();
  });

  it('escenario 8: rechaza caducidad a 31 días y acepta exactamente 30 días', async () => {
    const outside = createContext({ batch: {
      id: BATCH_ID, code: 'L-003', expirationDate: date('2026-12-08'), availableQuantity: 10,
      product: { id: 'product-1', name: 'Alimento', unitPrice: new Prisma.Decimal('20.00') },
    } });
    await expect(outside.service.create(validInput({ startDate: '2026-11-07', endDate: '2026-11-30' }))).rejects.toMatchObject({
      statusCode: 400,
      message: 'Solo se permiten promociones para lotes que caducan dentro de los próximos 30 días',
    });
    expect(outside.tx.promotion.create).not.toHaveBeenCalled();

    const boundary = createContext({ batch: {
      id: BATCH_ID, code: 'L-030', expirationDate: date('2026-12-07'), availableQuantity: 10,
      product: { id: 'product-1', name: 'Alimento', unitPrice: new Prisma.Decimal('20.00') },
    } });
    await boundary.service.create(validInput({ startDate: '2026-11-07', endDate: '2026-12-07' }));
    expect(boundary.tx.promotion.create).toHaveBeenCalledTimes(1);
  });

  it('trata como elegible un lote que caduca hoy', async () => {
    const { service, tx } = createContext({ batch: {
      id: BATCH_ID, code: 'L-HOY', expirationDate: date('2026-11-07'), availableQuantity: 2,
      product: { id: 'product-1', name: 'Alimento', unitPrice: new Prisma.Decimal('20.00') },
    } });
    await service.create(validInput({ startDate: '2026-11-07', endDate: '2026-11-07' }));
    expect(tx.promotion.create).toHaveBeenCalledTimes(1);
  });

  it('escenario 9: rechaza un lote sin existencias disponibles', async () => {
    const { service, tx } = createContext({ batch: {
      id: BATCH_ID, code: 'L-004', expirationDate: date('2026-11-20'), availableQuantity: 0,
      product: { id: 'product-1', name: 'Alimento', unitPrice: new Prisma.Decimal('20.00') },
    } });
    await expect(service.create(validInput({ startDate: '2026-11-07', endDate: '2026-11-15' }))).rejects.toMatchObject({
      statusCode: 400,
      message: 'No se pueden configurar promociones para lotes sin existencias disponibles',
    });
    expect(tx.promotion.create).not.toHaveBeenCalled();
  });

  it('rechaza lotes inexistentes y nunca modifica las existencias', async () => {
    const missing = createContext({ batch: null });
    await expect(missing.service.create(validInput())).rejects.toMatchObject({ statusCode: 404 });

    const successful = createContext();
    await successful.service.create(validInput());
    expect(successful.tx.batch).not.toHaveProperty('update');
    expect(successful.tx).not.toHaveProperty('product');
  });

  it('consulta promociones del lote en orden cronológico y devuelve los datos para HU-21', async () => {
    const { service, prisma } = createContext();
    prisma.promotion.findMany.mockResolvedValue([{
      id: 'promotion-1', batchId: BATCH_ID, percentage: new Prisma.Decimal('10.00'),
      startDate: date('2026-11-01'), endDate: date('2026-11-20'), promotionalPrice: new Prisma.Decimal('18.00'),
    }]);

    await expect(service.listForBatch(BATCH_ID)).resolves.toEqual([{
      id: 'promotion-1', batchId: BATCH_ID, percentage: '10', startDate: '2026-11-01',
      endDate: '2026-11-20', promotionalPrice: '18.00',
    }]);
    expect(prisma.promotion.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { batchId: BATCH_ID } }));
  });
});
