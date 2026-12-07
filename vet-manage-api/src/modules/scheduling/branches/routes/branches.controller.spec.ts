import { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import { ApiException } from '../../../../common/errors/api-exception.js';
import { ROLES } from '../../../../config/roles.catalog.js';
import { PERMISSIONS_METADATA } from '../../../identity/decorators/require-permissions.decorator.js';
import { PermissionsGuard } from '../../../identity/guards/permissions.guard.js';
import { BranchesController } from './branches.controller.js';

function canRegisterAs(roleName: string) {
  const permissions = new Set<string>(ROLES.find((role) => role.name === roleName)?.permissions ?? []);
  const guard = new PermissionsGuard(new Reflector(), { getPermissionKeys: vi.fn(async () => permissions) } as never);
  const context = {
    getHandler: () => Object.getOwnPropertyDescriptor(BranchesController.prototype, 'registerBranch')?.value as unknown,
    getClass: () => BranchesController,
    switchToHttp: () => ({ getRequest: () => ({ user: { id: 'user-1', personId: 'p-1' } }) }),
  };
  return guard.canActivate(context as never);
}

describe('BranchesController.registerBranch', () => {
  it('requiere branches:manage y permite al Administrador y al Gerente', async () => {
    const method = Object.getOwnPropertyDescriptor(BranchesController.prototype, 'registerBranch')?.value as object;
    expect(Reflect.getMetadata(PERMISSIONS_METADATA, method)).toEqual(['branches:manage']);
    await expect(canRegisterAs('administrator')).resolves.toBe(true);
    await expect(canRegisterAs('manager')).resolves.toBe(true);
  });

  it('rechaza con 403 al rol sin permiso', async () => {
    const error = await canRegisterAs('receptionist').catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiException);
    expect((error as ApiException).statusCode).toBe(403);
  });

  it('responde 201 con el mensaje de registro', async () => {
    const registerBranch = vi.fn(async () => ({ id: 'b-1', estado: true }));
    const controller = new BranchesController({} as never, { register: registerBranch } as never);

    await expect(controller.registerBranch({ nombre: 'Sur', direccion: 'Av. Central' })).resolves.toMatchObject({
      message: 'Sucursal registrada correctamente',
      data: { id: 'b-1', estado: true },
    });
    expect(registerBranch).toHaveBeenCalledWith({ nombre: 'Sur', direccion: 'Av. Central' });
  });
});
