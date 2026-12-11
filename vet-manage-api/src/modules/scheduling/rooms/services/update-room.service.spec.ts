import { describe, expect, it, vi } from 'vitest';
import { ApiException } from '../../../../common/errors/api-exception.js';
import { ROOM_MESSAGES as M } from './room-input.js';
import { UpdateRoomService } from './update-room.service.js';

const ROOM = '33333333-3333-4333-8333-333333333333';
const SUCURSAL = '11111111-1111-4111-8111-111111111111';

const current = { id: ROOM, sucursalId: SUCURSAL, nombre: 'Consultorio 1', tipo: 'CONSULTORIO', estado: true };

function build(options: {
  room?: typeof current | null;
  existing?: { id: string } | null;
} = {}) {
  const db = { tx: true };
  const repository = {
    transaction: vi.fn(async (operation: (tx: object) => Promise<unknown>) => operation(db)),
    findById: vi.fn(async () => (options.room === undefined ? current : options.room)),
    lockName: vi.fn(async () => undefined),
    findByNameInBranch: vi.fn(async () => options.existing ?? null),
    updateName: vi.fn(async (id: string, nombre: string) => ({ ...current, id, nombre })),
  };
  return { service: new UpdateRoomService(repository as never), repository, db };
}

async function rejection(promise: Promise<unknown>) {
  const error = await promise.catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(ApiException);
  return error as ApiException;
}

describe('UpdateRoomService', () => {
  it('Cambiar el nombre de un consultorio: guarda el nuevo nombre conservando el id', async () => {
    const { service, repository, db } = build();

    await expect(service.update(ROOM, { nombre: 'Consultorio General' })).resolves.toMatchObject({
      id: ROOM,
      nombre: 'Consultorio General',
    });
    expect(repository.findById).toHaveBeenCalledWith(ROOM, db);
    expect(repository.lockName).toHaveBeenCalledWith(SUCURSAL, 'Consultorio General', db);
    // Se excluye el propio consultorio de la búsqueda de duplicados.
    expect(repository.findByNameInBranch).toHaveBeenCalledWith(SUCURSAL, 'Consultorio General', db, ROOM);
    expect(repository.updateName).toHaveBeenCalledWith(ROOM, 'Consultorio General', db);
  });

  it('normaliza espacios del nombre antes de guardar', async () => {
    const { service, repository } = build();

    await service.update(ROOM, { nombre: '  Consultorio   General  ' });
    expect(repository.updateName).toHaveBeenCalledWith(ROOM, 'Consultorio General', expect.anything());
  });

  it('Intentar renombrar un consultorio inexistente: responde 404 y no actualiza', async () => {
    const { service, repository } = build({ room: null });

    const error = await rejection(service.update(ROOM, { nombre: 'Consultorio General' }));
    expect(error.statusCode).toBe(404);
    expect(error.message).toBe(M.roomNotFound);
    expect(repository.updateName).not.toHaveBeenCalled();
  });

  it('Intentar asignar un nombre que ya existe en la sucursal: 409 y conserva el nombre anterior', async () => {
    const { service, repository } = build({ existing: { id: 'otro-consultorio' } });

    const error = await rejection(service.update(ROOM, { nombre: 'Consultorio 2' }));
    expect(error.statusCode).toBe(409);
    expect(error.message).toBe(M.renameDuplicated);
    expect(repository.updateName).not.toHaveBeenCalled();
  });

  it('rechaza la edición de un consultorio inactivo', async () => {
    const { service, repository } = build({ room: { ...current, estado: false } });

    const error = await rejection(service.update(ROOM, { nombre: 'Consultorio 2' }));
    expect(error.statusCode).toBe(422);
    expect(error.message).toBe(M.editInactive);
    expect(repository.updateName).not.toHaveBeenCalled();
  });

  it('rechaza la edición si la baja ocurre después de consultar el estado', async () => {
    const { service, repository } = build();
    repository.updateName.mockRejectedValue(Object.assign(new Error('Update condition no longer matches'), { code: 'P2025' }));

    const error = await rejection(service.update(ROOM, { nombre: 'Consultorio 2' }));
    expect(error.statusCode).toBe(422);
    expect(error.message).toBe(M.editInactive);
  });

  it('el índice único de la base también se informa como nombre repetido', async () => {
    const { service, repository } = build();
    repository.updateName.mockRejectedValue(Object.assign(new Error('Unique constraint'), { code: 'P2002' }));

    expect((await rejection(service.update(ROOM, { nombre: 'Consultorio 2' }))).message).toBe(M.renameDuplicated);
  });

  it('rechaza un id o un nombre inválidos sin consultar la base', async () => {
    const { service, repository } = build();

    expect((await rejection(service.update('loja', { nombre: 'Consultorio General' }))).message).toBe(M.roomInvalid);
    expect((await rejection(service.update(ROOM, { nombre: '   ' }))).message).toBe(M.nameRequired);
    expect(repository.transaction).not.toHaveBeenCalled();
  });
});
