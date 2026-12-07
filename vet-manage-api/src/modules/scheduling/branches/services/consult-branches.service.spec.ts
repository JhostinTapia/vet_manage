import { describe, expect, it, vi } from 'vitest';
import { ConsultBranchesService } from './consult-branches.service.js';

describe('ConsultBranchesService', () => {
  it('E1 lista sucursales activas e inactivas con nombre y estado', async () => {
    const branches = [
      { id: 'b-1', nombre: 'Sucursal Centro', direccion: 'Centro', estado: true },
      { id: 'b-2', nombre: 'Sucursal Norte', direccion: 'Norte', estado: false },
    ];
    const repository = {
      findManagedBranches: vi.fn(async () => branches),
      findManagedBranchById: vi.fn(),
    };
    const service = new ConsultBranchesService(repository as never);

    await expect(service.list()).resolves.toEqual(branches);
    expect(repository.findManagedBranches).toHaveBeenCalledOnce();
  });

  it('E2 obtiene la ficha de sucursal con nombre, dirección y estado', async () => {
    const branch = { id: 'b-1', nombre: 'Sucursal Centro', direccion: 'Loja', estado: true };
    const repository = {
      findManagedBranches: vi.fn(),
      findManagedBranchById: vi.fn(async () => branch),
    };
    const service = new ConsultBranchesService(repository as never);

    await expect(service.detail('b-1')).resolves.toEqual(branch);
  });

  it('informa si la sucursal solicitada no existe', async () => {
    const repository = {
      findManagedBranches: vi.fn(),
      findManagedBranchById: vi.fn(async () => null),
    };
    const service = new ConsultBranchesService(repository as never);

    await expect(service.detail('missing')).rejects.toMatchObject({ statusCode: 404 });
  });
});
