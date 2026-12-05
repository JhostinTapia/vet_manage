import { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import { ApiException } from '../../../../common/errors/api-exception.js';
import { ROLES } from '../../../../config/roles.catalog.js';
import { PERMISSIONS_METADATA } from '../../../identity/decorators/require-permissions.decorator.js';
import { PermissionsGuard } from '../../../identity/guards/permissions.guard.js';
import { ClinicServicesController } from './clinic-services.controller.js';

// Ejecuta el guard real sobre register() con los permisos de un rol del catálogo.
function canRegisterAs(roleName: string) {
  const permissions = new Set<string>(ROLES.find((role) => role.name === roleName)?.permissions ?? []);
  const guard = new PermissionsGuard(new Reflector(), { getPermissionKeys: vi.fn(async () => permissions) } as never);
  const context = {
    getHandler: () => Object.getOwnPropertyDescriptor(ClinicServicesController.prototype, 'register')?.value as unknown,
    getClass: () => ClinicServicesController,
    switchToHttp: () => ({ getRequest: () => ({ user: { id: 'user-1', personId: 'p-1' } }) }),
  };
  return guard.canActivate(context as never);
}

describe('ClinicServicesController', () => {
  it('registrar un servicio exige services:manage', () => {
    const method = Object.getOwnPropertyDescriptor(ClinicServicesController.prototype, 'register')?.value as object;
    expect(Reflect.getMetadata(PERMISSIONS_METADATA, method)).toEqual(['services:manage']);
  });

  it('el administrador y el gerente pueden registrar servicios', async () => {
    await expect(canRegisterAs('administrator')).resolves.toBe(true);
    await expect(canRegisterAs('manager')).resolves.toBe(true);
  });

  it('Intentar registrar un servicio sin permiso: la recepcionista recibe 403', async () => {
    const error = await canRegisterAs('receptionist').catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiException);
    expect((error as ApiException).statusCode).toBe(403);
    expect((error as ApiException).message).toBe('No tiene permisos para realizar esta acción');
  });

  it('responde 201 con el mensaje de éxito', async () => {
    const register = vi.fn(async () => ({ id: 'svc-1' }));
    const controller = new ClinicServicesController({ register } as never);

    await expect(controller.register({ nombre: 'X', descripcion: 'Y' })).resolves.toMatchObject({
      message: 'Servicio registrado correctamente',
      data: { id: 'svc-1' },
    });
  });
});
