import { describe, expect, it, vi } from 'vitest';
import { ApiException } from '../../../../common/errors/api-exception.js';
import { BRANCH_MESSAGES as M } from './branch-input.js';
import { RegisterBranchService } from './register-branch.service.js';

const input = { nombre: 'Sucursal Sur', direccion: 'Av. Central 123, Loja' };

function build() {
  const repository = {
    create: vi.fn(async (data: object) => ({ id: 'branch-1', ...data, estado: true })),
  };
  return { service: new RegisterBranchService(repository as never), repository };
}

async function rejection(promise: Promise<unknown>) {
  const error = await promise.catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(ApiException);
  return error as ApiException;
}

describe('RegisterBranchService', () => {
  it('E1 registra una sucursal activa con nombre y dirección', async () => {
    const { service, repository } = build();

    await expect(service.register(input)).resolves.toMatchObject({ ...input, estado: true });
    expect(repository.create).toHaveBeenCalledWith(input);
  });

  it('E2 rechaza una dirección vacía sin guardar', async () => {
    const { service, repository } = build();

    const error = await rejection(service.register({ ...input, direccion: '  ' }));
    expect(error.statusCode).toBe(400);
    expect(error.message).toBe(M.addressRequired);
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('el nombre vacío propuesto se rechaza sin guardar', async () => {
    const { service, repository } = build();

    const error = await rejection(service.register({ ...input, nombre: '' }));
    expect(error.statusCode).toBe(400);
    expect(error.message).toBe(M.nameRequired);
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('el nombre duplicado propuesto se informa y no se guarda', async () => {
    const { service, repository } = build();
    repository.create.mockRejectedValue(Object.assign(new Error('Unique constraint'), { code: 'P2002' }));

    const error = await rejection(service.register(input));
    expect(error.statusCode).toBe(409);
    expect(error.message).toBe(M.duplicated);
  });
});
