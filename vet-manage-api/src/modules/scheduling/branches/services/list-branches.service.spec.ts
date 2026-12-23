import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { BranchRepository } from '../repositories/branch.repository.js';
import { ListBranchesService } from './list-branches.service.js';

describe('ListBranchesService', () => {
  const findActiveBranchesWithRooms = vi.fn();
  const findActiveServices = vi.fn();
  let service: ListBranchesService;

  beforeEach(() => {
    vi.resetAllMocks();
    findActiveBranchesWithRooms.mockResolvedValue([{ id: 'branch-1' }]);
    findActiveServices.mockResolvedValue([{ id: 'service-1', nombre: 'Consulta general' }]);
    service = new ListBranchesService(
      { findActiveBranchesWithRooms, findActiveServices } as unknown as BranchRepository,
    );
  });

  it('lista sucursales activas con sus salas', async () => {
    await expect(service.listBranches()).resolves.toEqual([{ id: 'branch-1' }]);
    expect(findActiveBranchesWithRooms).toHaveBeenCalledOnce();
  });

  it('lista los servicios activos de la agenda sin escribir datos', async () => {
    await expect(service.listServices()).resolves.toEqual([{ id: 'service-1', nombre: 'Consulta general' }]);
    expect(findActiveServices).toHaveBeenCalledOnce();
  });
});
