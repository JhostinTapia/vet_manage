import { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import { ApiException } from '../../../../common/errors/api-exception.js';
import { ROLES } from '../../../../config/roles.catalog.js';
import { PERMISSIONS_METADATA } from '../../../identity/decorators/require-permissions.decorator.js';
import { PermissionsGuard } from '../../../identity/guards/permissions.guard.js';
import { BranchesController } from './branches.controller.js';

function canConsultAs(methodName: 'listManagedBranches' | 'branchDetail', roleName: string) {
  const permissions = new Set<string>(ROLES.find((role) => role.name === roleName)?.permissions ?? []);
  const guard = new PermissionsGuard(new Reflector(), { getPermissionKeys: vi.fn(async () => permissions) } as never);
  const context = {
    getHandler: () => Object.getOwnPropertyDescriptor(BranchesController.prototype, methodName)?.value as unknown,
    getClass: () => BranchesController,
    switchToHttp: () => ({ getRequest: () => ({ user: { id: 'user-1', personId: 'p-1' } }) }),
  };
  return guard.canActivate(context as never);
}

describe('BranchesController consultation routes', () => {
  it('E1 y E2 requieren branches:manage para Administrador/Gerente', async () => {
    for (const methodName of ['listManagedBranches', 'branchDetail'] as const) {
      const method = Object.getOwnPropertyDescriptor(BranchesController.prototype, methodName)?.value as object;
      expect(Reflect.getMetadata(PERMISSIONS_METADATA, method)).toEqual(['branches:manage']);
      await expect(canConsultAs(methodName, 'administrator')).resolves.toBe(true);
      await expect(canConsultAs(methodName, 'manager')).resolves.toBe(true);
    }
  });

  it('rechaza con 403 al rol sin permiso', async () => {
    const error = await canConsultAs('listManagedBranches', 'receptionist').catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiException);
    expect((error as ApiException).statusCode).toBe(403);
  });

  it('responde con los mensajes de consulta y delega al servicio', async () => {
    const service = {
      list: vi.fn(async () => [{ id: 'b-1', estado: true }]),
      detail: vi.fn(async () => ({ id: 'b-1', direccion: 'Loja' })),
    };
    const controller = new BranchesController({} as never, service as never);

    await expect(controller.listManagedBranches()).resolves.toMatchObject({
      message: 'Sucursales consultadas',
      data: [{ id: 'b-1', estado: true }],
    });
    await expect(controller.branchDetail('b-1')).resolves.toMatchObject({
      message: 'Sucursal consultada',
      data: { id: 'b-1', direccion: 'Loja' },
    });
    expect(service.detail).toHaveBeenCalledWith('b-1');
  });
});
