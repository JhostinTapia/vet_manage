import 'reflect-metadata';
import { describe, expect, it, vi } from 'vitest';
import { ApiException } from '../../../common/errors/api-exception.js';
import { success } from '../../../common/errors/api-response.js';
import { ROLES } from '../../../config/roles.catalog.js';
import { PERMISSIONS_METADATA } from '../../identity/decorators/require-permissions.decorator.js';
import { PatientsController } from './patients.controller.js';

function build() {
  const activatePatient = {
    activate: vi.fn(async (id: string) => ({ message: 'Paciente activado exitosamente', patient: { id, status: 'ACTIVE' } })),
  };
  // Sin depender del orden del constructor (HU-08 también agrega una dependencia).
  const controller = Object.assign(Object.create(PatientsController.prototype) as PatientsController, {
    activatePatientService: activatePatient,
  });
  return { controller, activatePatient };
}

describe('PatientsController – activar paciente (HU-11)', () => {
  it('requiere pets:activate', () => {
    expect(Reflect.getMetadata(PERMISSIONS_METADATA, PatientsController.prototype.activatePatient)).toEqual(['pets:activate']);
  });

  it('delega con el id del usuario y responde con el mensaje del servicio', async () => {
    const { controller, activatePatient } = build();

    const response = await controller.activatePatient('p1', { user: { id: 'u-ger' } } as never);

    expect(activatePatient.activate).toHaveBeenCalledWith('p1', 'u-ger');
    expect(response).toEqual(success({ id: 'p1', status: 'ACTIVE' }, 'Paciente activado exitosamente'));
  });

  it('responde 401 sin usuario en la sesión', async () => {
    await expect(build().controller.activatePatient('p1', {} as never)).rejects.toBeInstanceOf(ApiException);
  });

  it('solo el Recepcionista y el Gerente tienen pets:activate (Veterinario y Técnico no)', () => {
    const withActivate = ROLES
      .filter((role) => role.name !== 'superadmin' && role.permissions.includes('pets:activate'))
      .map((role) => role.name);
    expect(withActivate.sort()).toEqual(['manager', 'receptionist']);
  });
});
