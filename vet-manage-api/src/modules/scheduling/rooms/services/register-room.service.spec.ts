import { describe, expect, it, vi } from 'vitest';
import { ApiException } from '../../../../common/errors/api-exception.js';
import { ROOM_MESSAGES as M } from './room-input.js';
import { RegisterRoomService } from './register-room.service.js';

const SUCURSAL = '11111111-1111-4111-8111-111111111111';
const input = { sucursalId: SUCURSAL, nombre: 'Consultorio 3' };

function build(options: {
  branch?: { id: string; nombre: string; estado: boolean } | null;
  existing?: { id: string } | null;
} = {}) {
  const db = { tx: true };
  const repository = {
    transaction: vi.fn(async (operation: (tx: object) => Promise<unknown>) => operation(db)),
    findBranch: vi.fn(async () => (options.branch === undefined
      ? { id: SUCURSAL, nombre: 'Sucursal Centro', estado: true }
      : options.branch)),
    lockName: vi.fn(async () => undefined),
    findByNameInBranch: vi.fn(async () => options.existing ?? null),
    create: vi.fn(async (data: object) => ({ id: 'room-1', ...data, tipo: 'CONSULTORIO', estado: true })),
  };
  return { service: new RegisterRoomService(repository as never), repository, db };
}

async function rejection(promise: Promise<unknown>) {
  const error = await promise.catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(ApiException);
  return error as ApiException;
}

describe('RegisterRoomService', () => {
  it('Registrar un consultorio en una sucursal activa: se guarda Activo como CONSULTORIO', async () => {
    const { service, repository, db } = build();

    await expect(service.register(input)).resolves.toMatchObject({
      ...input,
      tipo: 'CONSULTORIO',
      estado: true,
    });
    expect(repository.findBranch).toHaveBeenCalledWith(SUCURSAL, db);
    expect(repository.lockName).toHaveBeenCalledWith(SUCURSAL, 'Consultorio 3', db);
    expect(repository.create).toHaveBeenCalledWith(input, db);
  });

  it('Intentar registrar en una sucursal inexistente: responde 404', async () => {
    const { service, repository } = build({ branch: null });

    const error = await rejection(service.register(input));
    expect(error.statusCode).toBe(404);
    expect(error.message).toBe(M.branchNotFound);
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('Intentar registrar en una sucursal inactiva: responde 409 y no guarda', async () => {
    const { service, repository } = build({ branch: { id: SUCURSAL, nombre: 'Sucursal Centro', estado: false } });

    const error = await rejection(service.register(input));
    expect(error.statusCode).toBe(409);
    expect(error.message).toBe(M.branchInactive);
    expect(repository.lockName).not.toHaveBeenCalled();
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('Intentar registrar un nombre repetido en la misma sucursal sin distinguir mayúsculas: 409', async () => {
    const { service, repository, db } = build({ existing: { id: 'room-1' } });

    const error = await rejection(service.register({ ...input, nombre: 'consultorio 3' }));
    expect(error.statusCode).toBe(409);
    expect(error.message).toBe(M.duplicated);
    expect(repository.findByNameInBranch).toHaveBeenCalledWith(SUCURSAL, 'consultorio 3', db);
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('el índice único de la base también se informa como nombre repetido', async () => {
    const { service, repository } = build();
    repository.create.mockRejectedValue(Object.assign(new Error('Unique constraint'), { code: 'P2002' }));

    expect((await rejection(service.register(input))).message).toBe(M.duplicated);
  });

  it('Intentar guardar sin sucursal o sin nombre: no consulta la base', async () => {
    const { service, repository } = build();

    const error = await rejection(service.register({ sucursalId: '', nombre: '   ' }));
    expect(error.statusCode).toBe(400);
    expect(error.message).toBe(M.branchRequired);
    expect(error.errors).toEqual([M.branchRequired, M.nameRequired]);
    expect(repository.transaction).not.toHaveBeenCalled();
  });
});
