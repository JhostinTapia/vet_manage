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
  it('crea el precio y su movimiento en una única escritura', async () => {
    const create = vi.fn().mockResolvedValue({ id: 'r' });
    const repository = new RateRepository({ tarifa: { create } } as never);
    await repository.create('s', 'b', 18.5, 'actor');
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ data: {
      servicioId: 's', sucursalId: 'b', importe: 18.5,
      historial: { create: { tipo: 'REGISTRO', importeNuevo: 18.5, realizadoPorId: 'actor' } },
    } }));
    create.mockRejectedValue(Object.assign(new Error(), { code: 'P2002' }));
    await expect(repository.create('s', 'b', 30, 'actor')).rejects.toMatchObject({ statusCode: 409 });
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
