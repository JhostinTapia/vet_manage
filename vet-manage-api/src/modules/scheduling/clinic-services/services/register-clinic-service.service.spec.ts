import { describe, expect, it, vi } from 'vitest';
import { ApiException } from '../../../../common/errors/api-exception.js';
import { CLINIC_SERVICE_MESSAGES as M } from './clinic-service-input.js';
import { RegisterClinicServiceService } from './register-clinic-service.service.js';

const input = {
  nombre: 'Control postoperatorio',
  descripcion: 'Revisión de la herida y del estado general después de una cirugía',
};

function build(existing: { id: string } | null = null) {
  const db = { tx: true };
  const repository = {
    transaction: vi.fn(async (operation: (tx: object) => Promise<unknown>) => operation(db)),
    lockName: vi.fn(async () => undefined),
    findByName: vi.fn(async () => existing),
    create: vi.fn(async (data: object) => ({ id: 'svc-1', ...data, estado: true })),
  };
  return { service: new RegisterClinicServiceService(repository as never), repository, db };
}

async function rejection(promise: Promise<unknown>) {
  const error = await promise.catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(ApiException);
  return error as ApiException;
}

describe('RegisterClinicServiceService', () => {
  it('Registrar un servicio nuevo: se guarda Activo con su descripción', async () => {
    const { service, repository, db } = build();

    await expect(service.register(input)).resolves.toMatchObject({ ...input, estado: true, duracionMaximaMin: 30 });
    expect(repository.lockName).toHaveBeenCalledWith('Control postoperatorio', db);
    expect(repository.create).toHaveBeenCalledWith({ ...input, duracionMaximaMin: 30 }, db);
  });

  it('Intentar registrar un nombre repetido: "vacunación" frente a "Vacunación"', async () => {
    const { service, repository, db } = build({ id: 'vacunacion' });

    const error = await rejection(service.register({ ...input, nombre: 'vacunación' }));
    expect(error.statusCode).toBe(409);
    expect(error.message).toBe(M.duplicated);
    expect(repository.findByName).toHaveBeenCalledWith('vacunación', db);
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('el índice único de la base también se informa como nombre repetido', async () => {
    const { service, repository } = build();
    repository.create.mockRejectedValue(Object.assign(new Error('Unique constraint'), { code: 'P2002' }));

    expect((await rejection(service.register(input))).message).toBe(M.duplicated);
  });

  it('Intentar guardar sin nombre o sin descripción: no consulta la base', async () => {
    const { service, repository } = build();

    const error = await rejection(service.register({ nombre: '   ', descripcion: '' }));
    expect(error.statusCode).toBe(400);
    expect(error.message).toBe(M.nombreRequired);
    expect(error.errors).toEqual([M.nombreRequired, M.descripcionRequired]);
    expect(repository.transaction).not.toHaveBeenCalled();
  });

  it('Intentar guardar una descripción demasiado larga', async () => {
    const { service, repository } = build();

    const error = await rejection(service.register({ ...input, descripcion: 'a'.repeat(501) }));
    expect(error.message).toBe('La descripción no puede superar 500 caracteres');
    expect(repository.create).not.toHaveBeenCalled();
  });
});
