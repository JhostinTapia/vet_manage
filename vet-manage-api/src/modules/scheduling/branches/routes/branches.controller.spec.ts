import { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import { ApiException } from '../../../../common/errors/api-exception.js';
import { ROLES } from '../../../../config/roles.catalog.js';
import { PERMISSIONS_METADATA } from '../../../identity/decorators/require-permissions.decorator.js';
import { PermissionsGuard } from '../../../identity/guards/permissions.guard.js';
import { BranchesController } from './branches.controller.js';

type BranchManagementMethod =
  | 'listManagedBranches'
  | 'branchDetail'
  | 'registerBranch'
  | 'modifyBranch'
  | 'deactivateBranch';

function canManageAs(methodName: BranchManagementMethod, roleName: string) {
  const permissions = new Set<string>(ROLES.find((role) => role.name === roleName)?.permissions ?? []);
  const guard = new PermissionsGuard(new Reflector(), { getPermissionKeys: vi.fn(async () => permissions) } as never);
  const context = {
    getHandler: () => Object.getOwnPropertyDescriptor(BranchesController.prototype, methodName)?.value as unknown,
    getClass: () => BranchesController,
    switchToHttp: () => ({ getRequest: () => ({ user: { id: 'user-1', personId: 'p-1' } }) }),
  };
  return guard.canActivate(context as never);
}

describe('BranchesController management routes', () => {
  it('requiere branches:manage para Administrador y Gerente', async () => {
    const methods: BranchManagementMethod[] = [
      'listManagedBranches',
      'branchDetail',
      'registerBranch',
      'modifyBranch',
      'deactivateBranch',
    ];
    for (const methodName of methods) {
      const method = Object.getOwnPropertyDescriptor(BranchesController.prototype, methodName)?.value as object;
      expect(Reflect.getMetadata(PERMISSIONS_METADATA, method)).toEqual(['branches:manage']);
      await expect(canManageAs(methodName, 'administrator')).resolves.toBe(true);
      await expect(canManageAs(methodName, 'manager')).resolves.toBe(true);
    }
  });

  it('rechaza a Recepcionista con 403 para alta, consulta, edición y baja', async () => {
    const methods: BranchManagementMethod[] = [
      'listManagedBranches',
      'branchDetail',
      'registerBranch',
      'modifyBranch',
      'deactivateBranch',
    ];
    for (const methodName of methods) {
      const error = await canManageAs(methodName, 'receptionist').catch((caught: unknown) => caught);
      expect(error).toBeInstanceOf(ApiException);
      expect((error as ApiException).statusCode).toBe(403);
    }
  });

  it('responde con los mensajes de consulta y delega al servicio', async () => {
    const service = {
      list: vi.fn(async () => [{ id: 'b-1', estado: true }]),
      detail: vi.fn(async () => ({ id: 'b-1', direccion: 'Loja' })),
    };
    const controller = new BranchesController(
      {} as never,
      service as never,
      {} as never,
      {} as never,
      {} as never,
    );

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

  it('responde 201 con el mensaje de registro', async () => {
    const registerBranch = vi.fn(async () => ({ id: 'b-1', estado: true }));
    const controller = new BranchesController(
      {} as never,
      {} as never,
      { register: registerBranch } as never,
      {} as never,
      {} as never,
    );

    await expect(controller.registerBranch({ nombre: 'Sur', direccion: 'Av. Central' })).resolves.toMatchObject({
      message: 'Sucursal registrada correctamente',
      data: { id: 'b-1', estado: true },
    });
    expect(registerBranch).toHaveBeenCalledWith({ nombre: 'Sur', direccion: 'Av. Central' });
  });

  it('delega la modificación y responde con el mensaje propuesto', async () => {
    const modify = vi.fn(async () => ({ id: 'branch-1', direccion: 'Nueva dirección' }));
    const controller = new BranchesController(
      {} as never,
      {} as never,
      {} as never,
      { modify } as never,
      {} as never,
    );
    const input = { nombre: 'Sucursal Centro', direccion: 'Nueva dirección' };

    await expect(controller.modifyBranch('branch-1', input)).resolves.toMatchObject({
      message: 'Sucursal modificada correctamente',
      data: { id: 'branch-1', direccion: 'Nueva dirección' },
    });
    expect(modify).toHaveBeenCalledWith('branch-1', input);
  });

  it('responde con el mensaje propuesto al completar la baja', async () => {
    const deactivate = vi.fn(async () => ({ id: 'b-1', estado: false }));
    const controller = new BranchesController(
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      { deactivate } as never,
    );

    await expect(controller.deactivateBranch('b-1')).resolves.toMatchObject({
      message: 'Sucursal dada de baja correctamente',
      data: { id: 'b-1', estado: false },
    });
    expect(deactivate).toHaveBeenCalledWith('b-1');
  });
});
