import { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import { ApiException } from '../../../../common/errors/api-exception.js';
import { ROLES } from '../../../../config/roles.catalog.js';
import { PERMISSIONS_METADATA } from '../../../identity/decorators/require-permissions.decorator.js';
import { PermissionsGuard } from '../../../identity/guards/permissions.guard.js';
import { RoomsController } from './rooms.controller.js';

// Ejecuta el guard real sobre un método con los permisos de un rol del catálogo.
function canRunAs(roleName: string) {
  const permissions = new Set<string>(ROLES.find((role) => role.name === roleName)?.permissions ?? []);
  const guard = new PermissionsGuard(new Reflector(), { getPermissionKeys: vi.fn(async () => permissions) } as never);
  const context = {
    getHandler: () => Object.getOwnPropertyDescriptor(RoomsController.prototype, 'register')?.value as unknown,
    getClass: () => RoomsController,
    switchToHttp: () => ({ getRequest: () => ({ user: { id: 'user-1', personId: 'p-1' } }) }),
  };
  return guard.canActivate(context as never);
}

describe('RoomsController', () => {
  it('registrar un consultorio exige rooms:manage', () => {
    const method = Object.getOwnPropertyDescriptor(RoomsController.prototype, 'register')?.value as object;
    expect(Reflect.getMetadata(PERMISSIONS_METADATA, method)).toEqual(['rooms:manage']);
  });

  it('el administrador y el gerente pueden registrar consultorios', async () => {
    await expect(canRunAs('administrator')).resolves.toBe(true);
    await expect(canRunAs('manager')).resolves.toBe(true);
  });

  it('Intentar registrar un consultorio sin permiso: la recepcionista recibe 403', async () => {
    const error = await canRunAs('receptionist').catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiException);
    expect((error as ApiException).statusCode).toBe(403);
    expect((error as ApiException).message).toBe('No tiene permisos para realizar esta acción');
  });

  it('responde 201 con el mensaje de éxito', async () => {
    const register = vi.fn(async () => ({ id: 'room-1' }));
    const controller = new RoomsController({ register } as never);
    const input = { sucursalId: '11111111-1111-4111-8111-111111111111', nombre: 'Consultorio 3' };

    await expect(controller.register(input)).resolves.toMatchObject({
      message: 'Consultorio registrado correctamente',
      data: { id: 'room-1' },
    });
    expect(register).toHaveBeenCalledWith(input);
  });
});
