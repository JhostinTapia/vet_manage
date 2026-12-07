import { describe, expect, it, vi } from 'vitest';
import { ApiException } from '../../../../common/errors/api-exception.js';
import { ROOM_MESSAGES as M } from './room-input.js';
import { ListRoomsService } from './list-rooms.service.js';

const SUCURSAL = '11111111-1111-4111-8111-111111111111';

function build(options: { branch?: { id: string; nombre: string; estado: boolean } | null } = {}) {
  const repository = {
    findBranch: vi.fn(async () => (options.branch === undefined
      ? { id: SUCURSAL, nombre: 'Loja', estado: true }
      : options.branch)),
    listByBranch: vi.fn(async () => [
      { id: 'room-1', sucursalId: SUCURSAL, nombre: 'Consultorio 1', tipo: 'CONSULTORIO', estado: true },
      { id: 'room-2', sucursalId: SUCURSAL, nombre: 'Consultorio 2', tipo: 'CONSULTORIO', estado: false },
    ]),
    listBranches: vi.fn(async () => [
      { id: SUCURSAL, nombre: 'Loja', estado: true },
      { id: '22222222-2222-4222-8222-222222222222', nombre: 'Vilcabamba', estado: true },
    ]),
  };
  return { service: new ListRoomsService(repository as never), repository };
}

async function rejection(promise: Promise<unknown>) {
  const error = await promise.catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(ApiException);
  return error as ApiException;
}

describe('ListRoomsService', () => {
  it('devuelve los consultorios de la sucursal con su nombre y estado', async () => {
    const { service, repository } = build();

    await expect(service.list(SUCURSAL)).resolves.toHaveLength(2);
    expect(repository.findBranch).toHaveBeenCalledWith(SUCURSAL);
    expect(repository.listByBranch).toHaveBeenCalledWith(SUCURSAL);
  });

  it('devuelve una lista vacía cuando la sucursal no tiene consultorios', async () => {
    const { service, repository } = build();
    repository.listByBranch.mockResolvedValue([]);

    await expect(service.list(SUCURSAL)).resolves.toEqual([]);
  });

  it('exige la sucursal y valida que sea un UUID', async () => {
    const { service, repository } = build();

    expect((await rejection(service.list(undefined))).message).toBe(M.branchRequired);
    const invalid = await rejection(service.list('loja'));
    expect(invalid.statusCode).toBe(400);
    expect(invalid.message).toBe(M.branchInvalid);
    expect(repository.listByBranch).not.toHaveBeenCalled();
  });

  it('responde 404 si la sucursal no existe', async () => {
    const { service, repository } = build({ branch: null });

    const error = await rejection(service.list(SUCURSAL));
    expect(error.statusCode).toBe(404);
    expect(error.message).toBe(M.branchNotFound);
    expect(repository.listByBranch).not.toHaveBeenCalled();
  });

  it('lista las sucursales del selector', async () => {
    const { service, repository } = build();

    await expect(service.listBranches()).resolves.toHaveLength(2);
    expect(repository.listBranches).toHaveBeenCalled();
  });
});
