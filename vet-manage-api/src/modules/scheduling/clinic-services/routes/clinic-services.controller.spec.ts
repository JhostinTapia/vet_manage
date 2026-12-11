import { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import { ApiException } from '../../../../common/errors/api-exception.js';
import { ROLES } from '../../../../config/roles.catalog.js';
import { PERMISSIONS_METADATA } from '../../../identity/decorators/require-permissions.decorator.js';
import { PermissionsGuard } from '../../../identity/guards/permissions.guard.js';
import { ClinicServicesController } from './clinic-services.controller.js';

// Ejecuta el guard real sobre un método con los permisos de un rol del catálogo.
function canRunAs(method: 'register' | 'list' | 'detail' | 'modify' | 'inactivate' | 'reactivate', roleName: string) {
  const permissions = new Set<string>(ROLES.find((role) => role.name === roleName)?.permissions ?? []);
  const guard = new PermissionsGuard(new Reflector(), { getPermissionKeys: vi.fn(async () => permissions) } as never);
  const context = {
    getHandler: () => Object.getOwnPropertyDescriptor(ClinicServicesController.prototype, method)?.value as unknown,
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
    await expect(canRunAs('register', 'administrator')).resolves.toBe(true);
    await expect(canRunAs('register', 'manager')).resolves.toBe(true);
  });

  it('Intentar registrar un servicio sin permiso: la recepcionista recibe 403', async () => {
    const error = await canRunAs('register', 'receptionist').catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiException);
    expect((error as ApiException).statusCode).toBe(403);
    expect((error as ApiException).message).toBe('No tiene permisos para realizar esta acción');
  });

  it('responde 201 con el mensaje de éxito', async () => {
    const register = vi.fn(async () => ({ id: 'svc-1' }));
    const controller = new ClinicServicesController({ register } as never, {} as never, {} as never, {} as never);

    await expect(controller.register({ nombre: 'X', descripcion: 'Y' })).resolves.toMatchObject({
      message: 'Servicio registrado correctamente',
      data: { id: 'svc-1' },
    });
  });
  it('consultar el catálogo exige services:read', () => {
    const method = Object.getOwnPropertyDescriptor(ClinicServicesController.prototype, 'list')?.value as object;
    expect(Reflect.getMetadata(PERMISSIONS_METADATA, method)).toEqual(['services:read']);
  });

  it('el administrador, el gerente y la recepcionista pueden consultar el catálogo', async () => {
    for (const role of ['administrator', 'manager', 'receptionist']) {
      await expect(canRunAs('list', role)).resolves.toBe(true);
    }
  });

  it('el veterinario no puede consultar el catálogo', async () => {
    const error = await canRunAs('list', 'veterinarian').catch((caught: unknown) => caught);
    expect((error as ApiException).statusCode).toBe(403);
  });

  it('consulta el catálogo con los filtros y el usuario de la sesión', async () => {
    const list = vi.fn(async () => []);
    const controller = new ClinicServicesController({} as never, { list } as never, {} as never, {} as never);

    await expect(controller.list({ user: { id: 'u-1', personId: 'p-1' } } as never, 'consulta', 'ACTIVOS'))
      .resolves.toMatchObject({ message: 'Catálogo de servicios', data: [] });
    expect(list).toHaveBeenCalledWith('u-1', { nombre: 'consulta', estado: 'ACTIVOS' });
  });

  it('consultar y modificar un servicio exige services:manage', () => {
    for (const name of ['detail', 'modify'] as const) {
      const method = Object.getOwnPropertyDescriptor(ClinicServicesController.prototype, name)?.value as object;
      expect(Reflect.getMetadata(PERMISSIONS_METADATA, method)).toEqual(['services:manage']);
    }
  });

  it('el administrador y el gerente pueden modificar servicios', async () => {
    await expect(canRunAs('modify', 'administrator')).resolves.toBe(true);
    await expect(canRunAs('modify', 'manager')).resolves.toBe(true);
  });

  it('Intentar modificar un servicio sin permiso: la recepcionista recibe 403', async () => {
    const error = await canRunAs('modify', 'receptionist').catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiException);
    expect((error as ApiException).statusCode).toBe(403);
    expect((error as ApiException).message).toBe('No tiene permisos para realizar esta acción');
  });

  it('modifica el servicio indicado y responde con el mensaje de éxito', async () => {
    const modify = vi.fn(async () => ({ id: 'svc-1' }));
    const controller = new ClinicServicesController({} as never, {} as never, { modify } as never, {} as never);
    const input = { nombre: 'Vacunación', descripcion: 'Nueva' };

    await expect(controller.modify('svc-1', input)).resolves.toMatchObject({ message: 'Servicio actualizado correctamente' });
    expect(modify).toHaveBeenCalledWith('svc-1', input);
  });

  it('inactivar y reactivar un servicio exige services:manage', () => {
    for (const name of ['inactivate', 'reactivate'] as const) {
      const method = Object.getOwnPropertyDescriptor(ClinicServicesController.prototype, name)?.value as object;
      expect(Reflect.getMetadata(PERMISSIONS_METADATA, method)).toEqual(['services:manage']);
    }
  });

  it('el administrador y el gerente pueden inactivar y reactivar servicios', async () => {
    for (const role of ['administrator', 'manager']) {
      await expect(canRunAs('inactivate', role)).resolves.toBe(true);
      await expect(canRunAs('reactivate', role)).resolves.toBe(true);
    }
  });

  it('Intentar inactivar un servicio sin permiso: la recepcionista recibe 403', async () => {
    const error = await canRunAs('inactivate', 'receptionist').catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ApiException);
    expect((error as ApiException).statusCode).toBe(403);
    expect((error as ApiException).message).toBe('No tiene permisos para realizar esta acción');
  });

  it('responde con el mensaje de cada acción', async () => {
    const statusService = { inactivate: vi.fn(async () => ({ id: 's' })), reactivate: vi.fn(async () => ({ id: 's' })) };
    const controller = new ClinicServicesController({} as never, {} as never, {} as never, statusService as never);

    await expect(controller.inactivate('s')).resolves.toMatchObject({ message: 'Servicio inactivado correctamente' });
    await expect(controller.reactivate('s')).resolves.toMatchObject({ message: 'Servicio reactivado correctamente' });
  });
});
