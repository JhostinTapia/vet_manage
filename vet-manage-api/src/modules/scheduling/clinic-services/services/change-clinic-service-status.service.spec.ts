import { describe, expect, it, vi } from 'vitest';
import { ApiException } from '../../../../common/errors/api-exception.js';
import { CLINIC_SERVICE_MESSAGES as M } from './clinic-service-input.js';
import { ChangeClinicServiceStatusService } from './change-clinic-service-status.service.js';

const ID = '22222222-2222-4222-8222-222222222222';
const service = (estado: boolean) => ({
  id: ID,
  nombre: 'Consulta general',
  descripcion: 'Revisión general',
  duracionMaximaMin: 30,
  estado,
  creadoEn: new Date('2026-11-01T00:00:00.000Z'),
});

function build(changed: number, current: ReturnType<typeof service> | null) {
  const repository = {
    setStatus: vi.fn(async () => changed),
    findById: vi.fn(async () => current),
  };
  return { statusService: new ChangeClinicServiceStatusService(repository as never), repository };
}

async function rejection(promise: Promise<unknown>) {
  const error = await promise.catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(ApiException);
  return error as ApiException;
}

describe('ChangeClinicServiceStatusService', () => {
  it('Inactivar un servicio con citas existentes: solo cambia el estado del servicio', async () => {
    const { statusService, repository } = build(1, service(false));
    repository.findById.mockResolvedValueOnce(service(true));

    await expect(statusService.inactivate(ID)).resolves.toMatchObject({ estado: false });
    expect(repository.setStatus).toHaveBeenCalledWith(ID, false);
  });

  it('Reactivar un servicio: vuelve a estar activo', async () => {
    const { statusService, repository } = build(1, service(true));
    repository.findById.mockResolvedValueOnce(service(false));

    await expect(statusService.reactivate(ID)).resolves.toMatchObject({ estado: true });
    expect(repository.setStatus).toHaveBeenCalledWith(ID, true);
  });

  it('avisa si el servicio ya estaba inactivo o activo', async () => {
    const inactive = build(0, service(false));
    const error = await rejection(inactive.statusService.inactivate(ID));
    expect(error.statusCode).toBe(422);
    expect(error.message).toBe(M.alreadyInactive);

    const active = build(0, service(true));
    expect((await rejection(active.statusService.reactivate(ID))).message).toBe(M.alreadyActive);
  });

  it('distingue una solicitud de baja que trae un estado desactualizado', async () => {
    const { statusService, repository } = build(0, service(false));

    const error = await rejection(statusService.inactivate(ID, true));
    expect(error.statusCode).toBe(409);
    expect(error.message).toBe(M.concurrentStatusChange);
    expect(repository.setStatus).not.toHaveBeenCalled();
  });

  it('devuelve un conflicto si otra solicitud gana la actualización', async () => {
    const { statusService } = build(0, service(true));

    const error = await rejection(statusService.inactivate(ID, true));
    expect(error.statusCode).toBe(409);
    expect(error.message).toBe(M.concurrentStatusChange);
  });

  it('devuelve 404 si el servicio no existe o el id no es válido', async () => {
    const { statusService, repository } = build(0, null);

    expect((await rejection(statusService.inactivate(ID))).message).toBe(M.notFound);
    expect((await rejection(statusService.reactivate('abc'))).statusCode).toBe(404);
    expect(repository.setStatus).not.toHaveBeenCalled();
  });
});
