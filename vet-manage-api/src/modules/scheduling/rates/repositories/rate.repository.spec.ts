import { describe, expect, it, vi } from 'vitest';
import { RateRepository } from './rate.repository.js';

function build(current: { id: string; importe: number; estado: boolean } | null = null) {
  const transaction = {
    tarifa: {
      findUnique: vi.fn().mockResolvedValue(current),
      create: vi.fn().mockResolvedValue({ id: 'rate-1', importe: 20, estado: true }),
      update: vi.fn().mockResolvedValue({ id: 'rate-1', importe: 25, estado: true }),
    },
  };
  const prisma = {
    $transaction: vi.fn(async (callback: (tx: typeof transaction) => Promise<unknown>) => callback(transaction)),
    tarifa: {
      findMany: vi.fn().mockResolvedValue([]),
      findFirst: vi.fn(),
    },
    servicio: {
      update: vi.fn().mockResolvedValue({ id: 'service-1', estado: true }),
    },
  };
  return { repository: new RateRepository(prisma as never), prisma, transaction };
}

describe('RateRepository', () => {
  it('registra la primera tarifa de un servicio en una sucursal con su movimiento REGISTRO', async () => {
    const ctx = build(null);

    await expect(ctx.repository.upsert('service-1', 'branch-1', 20, 'admin-1'))
      .resolves.toMatchObject({ id: 'rate-1', importe: 20 });

    expect(ctx.prisma.$transaction).toHaveBeenCalledOnce();
    expect(ctx.transaction.tarifa.findUnique).toHaveBeenCalledWith(expect.objectContaining({
      where: { servicioId_sucursalId: { servicioId: 'service-1', sucursalId: 'branch-1' } },
    }));
    expect(ctx.transaction.tarifa.create).toHaveBeenCalledWith(expect.objectContaining({
      data: {
        servicioId: 'service-1',
        sucursalId: 'branch-1',
        importe: 20,
        historial: { create: { tipo: 'REGISTRO', importeNuevo: 20, realizadoPorId: 'admin-1' } },
      },
    }));
  });

  it('cambia el importe de la misma tarifa y guarda el cambio con su responsable', async () => {
    const ctx = build({ id: 'rate-1', importe: 20, estado: true });

    await ctx.repository.upsert('service-1', 'branch-1', 25, 'admin-1');

    expect(ctx.transaction.tarifa.create).not.toHaveBeenCalled();
    const call = ctx.transaction.tarifa.update.mock.calls[0][0] as { where: unknown; data: Record<string, unknown> };
    expect(call.where).toEqual({ id: 'rate-1' });
    expect(call.data).toMatchObject({
      importe: 25,
      estado: true,
      historial: { create: [{ tipo: 'CAMBIO_IMPORTE', importeAnterior: 20, importeNuevo: 25, realizadoPorId: 'admin-1' }] },
    });
    expect(call.data.fechaVigencia).toBeInstanceOf(Date);
  });

  it('al registrar de nuevo una tarifa inactiva la reactiva y deja ambos movimientos', async () => {
    const ctx = build({ id: 'rate-1', importe: 110, estado: false });

    await ctx.repository.upsert('service-1', 'branch-1', 120, 'admin-1');

    const call = ctx.transaction.tarifa.update.mock.calls[0][0] as { data: { historial: { create: { tipo: string }[] } } };
    expect(call.data.historial.create.map((movement) => movement.tipo)).toEqual(['REACTIVACION', 'CAMBIO_IMPORTE']);
  });

  it('con el mismo importe no agrega movimientos ni cambia la fecha de vigencia', async () => {
    const ctx = build({ id: 'rate-1', importe: 20, estado: true });

    await ctx.repository.upsert('service-1', 'branch-1', 20, 'admin-1');

    const call = ctx.transaction.tarifa.update.mock.calls[0][0] as { data: Record<string, unknown> };
    expect(call.data).toEqual({ importe: 20, estado: true, historial: { create: [] } });
  });

  it('consulta desde PostgreSQL todos los registros por defecto sin filtrar estado', async () => {
    const ctx = build();

    await ctx.repository.findMany();

    expect(ctx.prisma.tarifa.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: {},
      orderBy: [{ sucursalId: 'asc' }, { servicioId: 'asc' }, { fechaVigencia: 'desc' }],
    }));
  });

  it('activa el servicio persistiendo su estado en Prisma', async () => {
    const ctx = build();

    await ctx.repository.activateService('service-1');

    expect(ctx.prisma.servicio.update).toHaveBeenCalledWith({
      where: { id: 'service-1' },
      data: { estado: true },
      select: { id: true, nombre: true, estado: true },
    });
  });
});
