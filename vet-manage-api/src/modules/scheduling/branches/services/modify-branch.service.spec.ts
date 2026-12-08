import { describe, expect, it, vi } from 'vitest';
import { ApiException } from '../../../../common/errors/api-exception.js';
import { BRANCH_MESSAGES as M } from './branch-input.js';
import { ModifyBranchService } from './modify-branch.service.js';

const input = { nombre: 'Sucursal Centro', direccion: 'Nueva dirección, Loja' };

function build() {
  const repository = {
    updateManagedBranch: vi.fn(async (id: string, data: object) => ({ id, ...data, estado: true })),
  };
  return { service: new ModifyBranchService(repository as never), repository };
}

async function rejection(promise: Promise<unknown>) {
  const error = await promise.catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(ApiException);
  return error as ApiException;
}

describe('ModifyBranchService', () => {
  it('E1 actualiza dirección conservando el id de la sucursal vinculada a citas', async () => {
    const { service, repository } = build();

    await expect(service.modify('branch-1', input)).resolves.toMatchObject({
      id: 'branch-1',
      nombre: 'Sucursal Centro',
      direccion: 'Nueva dirección, Loja',
    });
    expect(repository.updateManagedBranch).toHaveBeenCalledWith('branch-1', input);
  });

  it('E2 rechaza un nombre vacío y conserva los datos previos', async () => {
    const { service, repository } = build();

    const error = await rejection(service.modify('branch-1', { ...input, nombre: ' ' }));
    expect(error.statusCode).toBe(400);
    expect(error.message).toBe(M.nameRequired);
    expect(repository.updateManagedBranch).not.toHaveBeenCalled();
  });

  it('rechaza la dirección vacía propuesta sin modificar', async () => {
    const { service, repository } = build();

    const error = await rejection(service.modify('branch-1', { ...input, direccion: '' }));
    expect(error.statusCode).toBe(400);
    expect(error.message).toBe(M.addressRequired);
    expect(repository.updateManagedBranch).not.toHaveBeenCalled();
  });

  it('informa el nombre duplicado propuesto sin modificar', async () => {
    const { service, repository } = build();
    repository.updateManagedBranch.mockRejectedValue(Object.assign(new Error('Unique constraint'), { code: 'P2002' }));

    const error = await rejection(service.modify('branch-1', input));
    expect(error.statusCode).toBe(409);
    expect(error.message).toBe(M.duplicated);
  });
});
