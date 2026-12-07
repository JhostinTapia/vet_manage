import { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import { ApiException } from '../../../../common/errors/api-exception.js';
import { ROLES } from '../../../../config/roles.catalog.js';
import { PERMISSIONS_METADATA } from '../../../identity/decorators/require-permissions.decorator.js';
import { PermissionsGuard } from '../../../identity/guards/permissions.guard.js';
import { BranchesController } from './branches.controller.js';

function canModifyAs(roleName: string) {
  const permissions = new Set<string>(ROLES.find((role) => role.name === roleName)?.permissions ?? []);
  const guard = new PermissionsGuard(new Reflector(), { getPermissionKeys: vi.fn(async () => permissions) } as never);
  const context = {
    getHandler: () => Object.getOwnPropertyDescriptor(BranchesController.prototype, 'modifyBranch')?.value as unknown,
    getClass: () => BranchesController,
    switchToHttp: () => ({ getRequest: () => ({ user: { id: 'user-1', personId: 'p-1' } }) }),
  };
  return guard.canActivate(context as never);
}

describe('BranchesController.modifyBranch', () => {
  it('requiere branches:manage y permite al Administrador y al Gerente', async () => {
    const method = Object.getOwnPropertyDescriptor(BranchesController.prototype, 'modifyBranch')?.value as object;
    expect(Reflect.getMetadata(PERMISSIONS_METADATA, method)).toEqual(['branches:manage']);
    await expect(canModifyAs('administrator')).resolves.toBe(true);
    await expect(canModifyAs('manager')).resolves.toBe(true);
  });

  it('rechaza con 403 al rol sin permiso', async () => {
    const error = await canModifyAs('receptionist').catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiException);
    expect((error as ApiException).statusCode).toBe(403);
  });

  it('delega la modificación y responde con el mensaje propuesto', async () => {
    const modify = vi.fn(async () => ({ id: 'branch-1', direccion: 'Nueva dirección' }));
    const controller = new BranchesController({} as never, {} as never, { modify } as never);
    const input = { nombre: 'Sucursal Centro', direccion: 'Nueva dirección' };

    await expect(controller.modifyBranch('branch-1', input)).resolves.toMatchObject({
      message: 'Sucursal modificada correctamente',
      data: { id: 'branch-1', direccion: 'Nueva dirección' },
    });
    expect(modify).toHaveBeenCalledWith('branch-1', input);
  });
});
