import { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import { ApiException } from '../../../../common/errors/api-exception.js';
import { ROLES } from '../../../../config/roles.catalog.js';
import { PERMISSIONS_METADATA } from '../../../identity/decorators/require-permissions.decorator.js';
import { PermissionsGuard } from '../../../identity/guards/permissions.guard.js';
import { RoomsController } from './rooms.controller.js';

// Ejecuta el guard real sobre un método con los permisos de un rol del catálogo.
function canRunAs(method: 'register' | 'list' | 'listBranches', roleName: string) {
  const permissions = new Set<string>(ROLES.find((role) => role.name === roleName)?.permissions ?? []);
  const guard = new PermissionsGuard(new Reflector(), { getPermissionKeys: vi.fn(async () => permissions) } as never);
  const context = {
    getHandler: () => Object.getOwnPropertyDescriptor(RoomsController.prototype, method)?.value as unknown,
    getClass: () => RoomsController,
    switchToHttp: () => ({ getRequest: () => ({ user: { id: 'user-1', personId: 'p-1' } }) }),
  };
  return guard.canActivate(context as never);
}

function permissionsOf(method: 'register' | 'list' | 'listBranches') {
  const descriptor = Object.getOwnPropertyDescriptor(RoomsController.prototype, method)?.value as object;
  return Reflect.getMetadata(PERMISSIONS_METADATA, descriptor);
}

describe('RoomsController', () => {
  it('registrar un consultorio exige rooms:manage', () => {
    expect(permissionsOf('register')).toEqual(['rooms:manage']);
  });

  it('consultar consultorios y sucursales exige rooms:read', () => {
    expect(permissionsOf('list')).toEqual(['rooms:read']);
    expect(permissionsOf('listBranches')).toEqual(['rooms:read']);
  });

  it('el administrador y el gerente pueden registrar y consultar consultorios', async () => {
    for (const method of ['register', 'list', 'listBranches'] as const) {
      await expect(canRunAs(method, 'administrator')).resolves.toBe(true);
      await expect(canRunAs(method, 'manager')).resolves.toBe(true);
    }
  });

  it('Intentar consultar consultorios sin permiso: la recepcionista recibe 403', async () => {
    const error = await canRunAs('list', 'receptionist').catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiException);
    expect((error as ApiException).statusCode).toBe(403);
    expect((error as ApiException).message).toBe('No tiene permisos para realizar esta acción');
  });

  it('responde 201 con el mensaje de éxito al registrar', async () => {
    const register = vi.fn(async () => ({ id: 'room-1' }));
    const controller = new RoomsController({ register } as never, {} as never);
    const input = { sucursalId: '11111111-1111-4111-8111-111111111111', nombre: 'Consultorio 3' };

    await expect(controller.register(input)).resolves.toMatchObject({
      message: 'Consultorio registrado correctamente',
      data: { id: 'room-1' },
    });
    expect(register).toHaveBeenCalledWith(input);
  });

  it('consulta los consultorios de la sucursal indicada y responde con el mensaje de éxito', async () => {
    const list = vi.fn(async () => [{ id: 'room-1' }]);
    const controller = new RoomsController({} as never, { list } as never);

    await expect(controller.list('sucursal-1')).resolves.toMatchObject({
      message: 'Consultorios de la sucursal',
      data: [{ id: 'room-1' }],
    });
    expect(list).toHaveBeenCalledWith('sucursal-1');
  });

  it('devuelve las sucursales del selector', async () => {
    const listBranches = vi.fn(async () => [{ id: 'b-1', nombre: 'Loja', estado: true }]);
    const controller = new RoomsController({} as never, { listBranches } as never);

    await expect(controller.listBranches()).resolves.toMatchObject({
      message: 'Sucursales para consultar consultorios',
      data: [{ id: 'b-1', nombre: 'Loja', estado: true }],
    });
  });
});
