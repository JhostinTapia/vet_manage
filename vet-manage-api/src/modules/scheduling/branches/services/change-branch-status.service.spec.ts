import { describe, expect, it, vi } from 'vitest';
import { ApiException } from '../../../../common/errors/api-exception.js';
import { BRANCH_STATUS_MESSAGES as M } from './change-branch-status.service.js';
import { ChangeBranchStatusService } from './change-branch-status.service.js';

describe('ChangeBranchStatusService', () => {
  it('E1 da de baja lógicamente y conserva la sucursal por su id', async () => {
    const branch = { id: 'b-1', nombre: 'Sucursal Centro', direccion: 'Loja', estado: false };
    const repository = {
      deactivate: vi.fn(async () => ({ count: 1 })),
      findManagedBranchById: vi.fn(async () => branch),
    };
    const service = new ChangeBranchStatusService(repository as never);

    await expect(service.deactivate('b-1')).resolves.toEqual(branch);
    expect(repository.deactivate).toHaveBeenCalledWith('b-1');
    expect(repository.findManagedBranchById).toHaveBeenCalledWith('b-1');
  });

  it('informa si la sucursal ya estaba inactiva', async () => {
    const repository = {
      deactivate: vi.fn(async () => ({ count: 0 })),
      findManagedBranchById: vi.fn(async () => ({ id: 'b-1', estado: false })),
    };
    const service = new ChangeBranchStatusService(repository as never);
    const error = await service.deactivate('b-1').catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(ApiException);
    expect((error as ApiException).message).toBe(M.alreadyInactive);
  });
});
