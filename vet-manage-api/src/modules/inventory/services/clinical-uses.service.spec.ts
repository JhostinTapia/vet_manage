import { Logger } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ClinicalUsesService } from './clinical-uses.service.js';

const appointmentId = '123e4567-e89b-42d3-a456-426614174000';
const productId = '123e4567-e89b-42d3-a456-426614174001';
const userId = '123e4567-e89b-42d3-a456-426614174002';
const input = { appointmentId, productId, quantity: 3 };
const VALID = new Date('2999-01-01');
const EXPIRED = new Date('2000-01-01');

type TestBatch = {
  id: string;
  code: string;
  availableQuantity: number;
  expirationDate: Date;
};
const lot = (code: string, availableQuantity: number, expirationDate = VALID): TestBatch => ({ id: code, code, availableQuantity, expirationDate });

// Los lotes se entregan ya ordenados, como los devuelve la consulta.
function setup(batches: TestBatch[] = [lot('L-ANT-001', 20), lot('L-ANT-002', 20)]) {
  const tx = {
    cita: {
      findFirst: vi.fn().mockResolvedValue({ id: appointmentId, numero: 7 }),
    },
    product: {
      findFirst: vi.fn().mockResolvedValue({ id: productId }),
      updateManyAndReturn: vi.fn().mockResolvedValue([{ id: productId, stock: 37 }]),
    },
    batch: {
      findMany: vi.fn(async () => batches.filter(({ availableQuantity }) => availableQuantity > 0).map((item) => ({ ...item }))),
      updateManyAndReturn: vi.fn(async ({ where, data }: any) => {
        const batch = batches.find(({ id }) => id === where.id)!;
        if (batch.availableQuantity < where.availableQuantity.gte) return [];
        batch.availableQuantity -= data.availableQuantity.decrement;
        return [{ ...batch }];
      }),
    },
    inventoryMovement: {
      create: vi.fn(async ({ data }: any) => ({
        id: 'movement-1',
        ...data,
        occurredAt: new Date('2026-12-08T15:00:00.000Z'),
        batch: {
          id: data.batchId,
          code: data.batchId,
          product: { id: productId, code: 'PR-1', name: 'Antiparasitario X' },
        },
        user: {
          id: userId,
          person: { firstName: 'Valentina', lastName: 'Ruiz' },
        },
        appointment: {
          id: appointmentId,
          numero: 7,
          fechaHora: new Date('2026-12-08T10:00:00.000Z'),
          paciente: { name: 'Luna' },
        },
      })),
    },
  };
  const prisma = {
    $transaction: vi.fn((callback) => callback(tx)),
    cita: { findMany: vi.fn() },
    product: { findMany: vi.fn() },
    inventoryMovement: { findMany: vi.fn() },
  };
  const audit = { record: vi.fn() };
  const expectNothingSaved = () => {
    expect(tx.batch.updateManyAndReturn).not.toHaveBeenCalled();
    expect(tx.product.updateManyAndReturn).not.toHaveBeenCalled();
    expect(tx.inventoryMovement.create).not.toHaveBeenCalled();
  };
  return {
    service: new ClinicalUsesService(prisma as never, audit as never),
    prisma,
    tx,
    batches,
    audit,
    expectNothingSaved,
  };
}

describe('ClinicalUsesService (HU-07)', () => {
  beforeEach(() => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {});
  });

  it('escenario 1: descuenta solo del primer lote y registra el movimiento asociado a la consulta', async () => {
    const { service, tx, batches } = setup();
    const result = await service.register(input, userId);

    expect(batches.map(({ availableQuantity }) => availableQuantity)).toEqual([17, 20]);
    expect(tx.batch.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        orderBy: [{ expirationDate: 'asc' }, { createdAt: 'asc' }, { code: 'asc' }],
      }),
    );
    expect(tx.product.updateManyAndReturn).toHaveBeenCalledWith(expect.objectContaining({ data: { stock: { decrement: 3 } } }));
    expect(tx.inventoryMovement.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          batchId: 'L-ANT-001',
          type: 'USO_CLINICO',
          quantity: 3,
          stockBefore: 20,
          stockAfter: 17,
          reason: 'Uso clínico en la consulta N.º 7',
          userId,
          appointmentId,
        },
      }),
    );
    expect(result.movement).toMatchObject({
      type: 'USO_CLINICO',
      quantity: 3,
      previousBalance: 20,
      resultingBalance: 17,
      occurredAt: '2026-12-08T15:00:00.000Z',
      batch: { code: 'L-ANT-001', product: { name: 'Antiparasitario X' } },
      user: { firstName: 'Valentina', lastName: 'Ruiz' },
      consultation: { number: 7, patientName: 'Luna' },
    });
  });

  it('escenario 2: rechaza la salida e informa el stock actual', async () => {
    const { service, expectNothingSaved } = setup([lot('L-ANT-001', 2)]);
    await expect(service.register(input, userId)).rejects.toMatchObject({
      statusCode: 409,
      message: 'Unidades de producto insuficiente. Cantidad actual en stock: 2',
    });
    expectNothingSaved();
  });

  it('usa el siguiente lote cuando el primero no cubre toda la cantidad', async () => {
    const { service, batches } = setup([lot('L-ANT-001', 2), lot('L-ANT-002', 20)]);
    await service.register(input, userId);
    expect(batches.map(({ availableQuantity }) => availableQuantity)).toEqual([2, 17]);
  });

  it('rechaza si ningún lote cubre la cantidad aunque la suma alcance', async () => {
    const { service, expectNothingSaved } = setup([lot('L-ANT-001', 2), lot('L-ANT-002', 2)]);
    await expect(service.register(input, userId)).rejects.toMatchObject({
      message: 'Unidades de producto insuficiente. Cantidad actual en stock: 4 (máximo por lote: 2)',
    });
    expectNothingSaved();
  });

  it('no utiliza lotes caducados', async () => {
    const { service, expectNothingSaved } = setup([lot('L-VENCIDO', 20, EXPIRED)]);
    await expect(service.register(input, userId)).rejects.toMatchObject({
      message: 'Unidades de producto insuficiente. Cantidad actual en stock: 0',
    });
    expectNothingSaved();
  });

  it('prueba el siguiente lote si otra operación consumió el primero', async () => {
    const { service, tx, batches } = setup();
    tx.batch.updateManyAndReturn.mockResolvedValueOnce([]);
    await service.register(input, userId);
    expect(batches.map(({ availableQuantity }) => availableQuantity)).toEqual([20, 17]);
  });

  it.each([0, -1, 2.5])('escenario 3: rechaza la cantidad %s sin abrir una transacción', async (quantity) => {
    const { service, prisma } = setup();
    await expect(service.register({ ...input, quantity }, userId)).rejects.toMatchObject({
      statusCode: 400,
      message: 'La cantidad utilizada debe ser un número entero mayor que cero',
    });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('rechaza una consulta no disponible y un producto inexistente', async () => {
    const { service, tx, expectNothingSaved } = setup();
    tx.product.findFirst.mockResolvedValueOnce(null);
    await expect(service.register(input, userId)).rejects.toMatchObject({
      statusCode: 404,
      message: 'El producto seleccionado no existe',
    });
    tx.cita.findFirst.mockResolvedValueOnce(null);
    await expect(service.register(input, userId)).rejects.toMatchObject({
      statusCode: 404,
    });
    expect(tx.cita.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: appointmentId,
          tipo: 'CONSULTA',
          estado: { notIn: ['CANCELADA', 'NO_ASISTIO'] },
        },
      }),
    );
    expectNothingSaved();
  });

  it('informa un error controlado si falla el registro', async () => {
    const { service, tx } = setup();
    tx.inventoryMovement.create.mockRejectedValue(new Error('fallo'));
    await expect(service.register(input, userId)).rejects.toMatchObject({
      statusCode: 500,
      message: 'No se pudo registrar la salida por uso clínico',
    });
  });

  it('lista las consultas con paciente y veterinario', async () => {
    const { service, prisma } = setup();
    prisma.cita.findMany.mockResolvedValue([
      {
        id: appointmentId,
        numero: 7,
        fechaHora: new Date('2026-12-08T10:00:00.000Z'),
        paciente: { name: 'Luna' },
        veterinario: { person: { firstName: 'Valentina', lastName: 'Ruiz' } },
      },
    ]);
    await expect(service.listConsultations()).resolves.toEqual([
      {
        id: appointmentId,
        number: 7,
        date: '2026-12-08T10:00:00.000Z',
        patientName: 'Luna',
        veterinarianName: 'Valentina Ruiz',
      },
    ]);
  });

  it('lista apenas consultas y procedimientos en curso con pacientes y clientes activos', async () => {
    const { service, prisma } = setup();
    prisma.cita.findMany.mockResolvedValue([
      {
        id: appointmentId,
        numero: 9,
        tipo: 'CIRUGIA',
        fechaHora: new Date('2026-12-08T15:00:00.000Z'),
        paciente: { name: 'Luna' },
        veterinario: { person: { firstName: 'Valentina', lastName: 'Ruiz' } },
        servicio: { nombre: 'Cirugía menor', procedimientos: [{ id: 'proc-1' }] },
      },
    ]);

    await expect(service.listClinicalActs()).resolves.toEqual([
      {
        id: appointmentId,
        number: 9,
        date: '2026-12-08T15:00:00.000Z',
        patientName: 'Luna',
        veterinarianName: 'Valentina Ruiz',
        kind: 'PROCEDURE',
        procedureName: 'Cirugía menor',
        appointmentType: 'CIRUGIA',
      },
    ]);
    expect(prisma.cita.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          estado: 'EN_CURSO',
          paciente: { status: 'ACTIVE', client: { status: 'ACTIVE' } },
        }),
      }),
    );
  });

  it('solo ofrece insumos con existencias en lotes vigentes', async () => {
    const { service, prisma } = setup();
    prisma.product.findMany.mockResolvedValue([
      {
        id: 'expired',
        code: 'P-1',
        name: 'Caducado',
        description: 'No disponible',
        stock: 3,
        batches: [{ availableQuantity: 3, expirationDate: EXPIRED }],
      },
      {
        id: 'usable',
        code: 'P-2',
        name: 'Jeringa 3 ml',
        description: 'Jeringa estéril',
        stock: 4,
        batches: [{ availableQuantity: 2, expirationDate: VALID }],
      },
    ]);

    await expect(service.listAvailableSupplies()).resolves.toEqual([
      {
        id: 'usable',
        code: 'P-2',
        name: 'Jeringa 3 ml',
        description: 'Jeringa estéril',
        stock: 2,
      },
    ]);
  });

  it('registra varios insumos de un procedimiento en curso y audita la operación junto con los movimientos', async () => {
    const { service, tx, audit } = setup();
    tx.cita.findFirst.mockResolvedValue({
      id: appointmentId,
      numero: 7,
      paciente: { name: 'Luna' },
      servicio: { nombre: 'Cirugía menor', procedimientos: [{ id: 'proc-1' }] },
    });
    tx.product.findFirst.mockResolvedValueOnce({ id: 'product-1' }).mockResolvedValueOnce({ id: 'product-2' });
    tx.product.updateManyAndReturn.mockResolvedValueOnce([{ id: 'product-1', stock: 38 }]).mockResolvedValueOnce([{ id: 'product-2', stock: 36 }]);

    const result = await service.registerMany(
      {
        appointmentId,
        items: [
          { productId: '123e4567-e89b-42d3-a456-426614174001', quantity: 2 },
          { productId: '123e4567-e89b-42d3-a456-426614174003', quantity: 4 },
        ],
      },
      userId,
    );

    expect(result.items).toHaveLength(2);
    expect(tx.inventoryMovement.create).toHaveBeenCalledTimes(2);
    expect(tx.inventoryMovement.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          reason: 'Uso clínico en el servicio Cirugía menor (cita N.º 7)',
        }),
      }),
    );
    expect(audit.record).toHaveBeenCalledWith(
      tx,
      expect.objectContaining({
        actorId: userId,
        action: 'Registrar',
        module: 'Insumos utilizados',
        affectedRecord: 'Luna · Cita N.º 7',
      }),
    );
    expect(tx.cita.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ estado: 'EN_CURSO' }),
      }),
    );
  });

  it('no registra movimientos si el insumo no está disponible en farmacia', async () => {
    const { service, audit, expectNothingSaved } = setup([lot('L-VENCIDO', 5, EXPIRED)]);
    await expect(
      service.registerMany(
        {
          appointmentId,
          items: [{ productId, quantity: 1 }],
        },
        userId,
      ),
    ).rejects.toMatchObject({
      statusCode: 409,
      message: 'El insumo no se encuentra disponible en la farmacia',
    });
    expectNothingSaved();
    expect(audit.record).not.toHaveBeenCalled();
  });

  it('rechaza cantidades no válidas antes de iniciar la transacción', async () => {
    const { service, prisma } = setup();
    await expect(
      service.registerMany(
        {
          appointmentId,
          items: [{ productId, quantity: 0 }],
        },
        userId,
      ),
    ).rejects.toMatchObject({
      statusCode: 400,
      message: 'Ingrese una cantidad mayor a cero',
    });
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it('consulta los insumos usados con nombre, cantidad y descripción', async () => {
    const { service, prisma } = setup();
    prisma.inventoryMovement.findMany.mockResolvedValue([
      {
        id: 'movement-1',
        quantity: 2,
        occurredAt: new Date('2026-12-08T15:00:00.000Z'),
        batch: {
          id: 'batch-1',
          code: 'LOT-1',
          product: {
            id: productId,
            code: 'P-1',
            name: 'Jeringa 3 ml',
            description: 'Estéril',
          },
        },
        user: {
          id: userId,
          person: { firstName: 'Valentina', lastName: 'Ruiz' },
        },
        appointment: {
          id: appointmentId,
          numero: 7,
          fechaHora: new Date('2026-12-08T10:00:00.000Z'),
          paciente: { name: 'Luna' },
        },
      },
    ]);

    await expect(service.listUsedSupplies(appointmentId)).resolves.toEqual([
      {
        id: 'movement-1',
        productId,
        productName: 'Jeringa 3 ml',
        description: 'Estéril',
        quantity: 2,
        occurredAt: '2026-12-08T15:00:00.000Z',
        userName: 'Valentina Ruiz',
        batchCode: 'LOT-1',
      },
    ]);
  });
});
