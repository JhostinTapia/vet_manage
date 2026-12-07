import { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import { ApiException } from '../../../../common/errors/api-exception.js';
import { ROLES } from '../../../../config/roles.catalog.js';
import { PERMISSIONS_METADATA } from '../../../identity/decorators/require-permissions.decorator.js';
import { PermissionsGuard } from '../../../identity/guards/permissions.guard.js';
import { BranchesController } from './branches.controller.js';

function canDeactivateAs(roleName: string) {
  const permissions = new Set<string>(ROLES.find((role) => role.name === roleName)?.permissions ?? []);
  const guard = new PermissionsGuard(new Reflector(), { getPermissionKeys: vi.fn(async () => permissions) } as never);
  const context = {
    getHandler: () => Object.getOwnPropertyDescriptor(BranchesController.prototype, 'deactivateBranch')?.value as unknown,
    getClass: () => BranchesController,
    switchToHttp: () => ({ getRequest: () => ({ user: { id: 'user-1', personId: 'p-1' } }) }),
  };
  return guard.canActivate(context as never);
}

describe('BranchesController.deactivateBranch', () => {
  it('requiere branches:manage y permite al Administrador y al Gerente', async () => {
    const method = Object.getOwnPropertyDescriptor(BranchesController.prototype, 'deactivateBranch')?.value as object;
    expect(Reflect.getMetadata(PERMISSIONS_METADATA, method)).toEqual(['branches:manage']);
    await expect(canDeactivateAs('administrator')).resolves.toBe(true);
    await expect(canDeactivateAs('manager')).resolves.toBe(true);
  });

  it('rechaza con 403 al rol sin permiso', async () => {
    const error = await canDeactivateAs('receptionist').catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiException);
    expect((error as ApiException).statusCode).toBe(403);
  });

  it('responde con el mensaje propuesto al completar la baja', async () => {
    const deactivate = vi.fn(async () => ({ id: 'b-1', estado: false }));
    const controller = new BranchesController({} as never, {} as never, { deactivate } as never);

    await expect(controller.deactivateBranch('b-1')).resolves.toMatchObject({
      message: 'Sucursal dada de baja correctamente',
      data: { id: 'b-1', estado: false },
    });
    expect(deactivate).toHaveBeenCalledWith('b-1');
  });
});
