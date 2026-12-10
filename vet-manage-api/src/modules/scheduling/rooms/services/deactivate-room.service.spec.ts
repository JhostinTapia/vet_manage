import { describe, expect, it, vi } from 'vitest';
import { ApiException } from '../../../../common/errors/api-exception.js';
import { ROOM_MESSAGES as M } from './room-input.js';
import { DeactivateRoomService } from './deactivate-room.service.js';

const ROOM = '33333333-3333-4333-8333-333333333333';
const SUCURSAL = '11111111-1111-4111-8111-111111111111';

const active = { id: ROOM, sucursalId: SUCURSAL, nombre: 'Consultorio 1', tipo: 'CONSULTORIO', estado: true };
const inactive = { ...active, estado: false };

function build(options: { changed?: number; current?: typeof active | null } = {}) {
  const repository = {
    setStatus: vi.fn(async () => options.changed ?? 1),
    findById: vi.fn(async () => (options.current === undefined ? active : options.current)),
  };
  return { service: new DeactivateRoomService(repository as never), repository };
}

async function rejection(promise: Promise<unknown>) {
  const error = await promise.catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(ApiException);
  return error as ApiException;
}

describe('DeactivateRoomService', () => {
  it('Confirmar la baja de un consultorio con citas: queda inactivo sin eliminarse', async () => {
    const { service, repository } = build();
    repository.findById.mockResolvedValueOnce(active).mockResolvedValueOnce(inactive);

    await expect(service.deactivate(ROOM)).resolves.toMatchObject({ id: ROOM, estado: false });
    expect(repository.setStatus).toHaveBeenCalledWith(ROOM, false);
    expect(repository.findById).toHaveBeenCalledWith(ROOM);
  });

  it('Intentar dar de baja un consultorio ya inactivo: 422', async () => {
    const { service } = build({ changed: 0, current: inactive });

    const error = await rejection(service.deactivate(ROOM));
    expect(error.statusCode).toBe(422);
    expect(error.message).toBe(M.alreadyInactive);
  });

  it('devuelve conflicto cuando otra solicitud dio de baja el consultorio', async () => {
    const { service } = build({ changed: 0 });

    const error = await rejection(service.deactivate(ROOM, true));
    expect(error.statusCode).toBe(409);
    expect(error.message).toBe(M.concurrentDeactivation);
  });

  it('Intentar dar de baja un consultorio inexistente: 404', async () => {
    const { service } = build({ changed: 0, current: null });

    const error = await rejection(service.deactivate(ROOM));
    expect(error.statusCode).toBe(404);
    expect(error.message).toBe(M.roomNotFound);
  });

  it('valida el id antes de tocar la base', async () => {
    const { service, repository } = build();

    const error = await rejection(service.deactivate('consultorio-1'));
    expect(error.statusCode).toBe(400);
    expect(error.message).toBe(M.roomInvalid);
    expect(repository.setStatus).not.toHaveBeenCalled();
  });
});
