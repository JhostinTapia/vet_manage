import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../../../../infrastructure/database/prisma/prisma.service.js';
import { BranchRepository } from './branch.repository.js';

describe('BranchRepository - servicios de la agenda', () => {
  it('devuelve únicamente los servicios activos ordenados por nombre', async () => {
    const servicio = { findMany: vi.fn().mockResolvedValue([]) };
    const repository = new BranchRepository({ servicio } as unknown as PrismaService);

    await repository.findActiveServices();

    expect(servicio.findMany).toHaveBeenCalledWith({
      where: { estado: true },
      orderBy: { nombre: 'asc' },
      select: { id: true, nombre: true, descripcion: true, duracionMaximaMin: true },
    });
  });
});
