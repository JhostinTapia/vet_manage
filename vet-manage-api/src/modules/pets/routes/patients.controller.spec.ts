import 'reflect-metadata';
import { ParseUUIDPipe, ValidationPipe } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { ApiException } from '../../../common/errors/api-exception.js';
import { success } from '../../../common/errors/api-response.js';
import { PERMISSIONS_METADATA } from '../../identity/decorators/require-permissions.decorator.js';
import { UpdatePatientDto } from '../dtos/patients/update-patient.dto.js';
import { PatientsController } from './patients.controller.js';

function build() {
  const updatePatient = {
    execute: vi.fn(async () => ({ message: 'Datos del paciente actualizados exitosamente', patient: { id: 'p1', name: 'Firulais Jr.' } })),
  };
  // Sin depender del orden del constructor (HU-11 también agrega una dependencia).
  const controller = Object.assign(Object.create(PatientsController.prototype) as PatientsController, {
    updatePatientService: updatePatient,
  });
  return { controller, updatePatient };
}

const permissionsOf = (method: keyof PatientsController) =>
  Reflect.getMetadata(PERMISSIONS_METADATA, PatientsController.prototype[method]) as string[];

// Misma configuración que el ValidationPipe global de main.ts.
const globalPipe = new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true });
const validateBody = (body: Record<string, unknown>) =>
  globalPipe.transform(body, { type: 'body', metatype: UpdatePatientDto });

describe('PatientsController – actualizar paciente (HU-08)', () => {
  it('requiere pets:update', () => {
    expect(permissionsOf('updatePatient')).toEqual(['pets:update']);
  });

  it('delega en el servicio con el id del usuario y responde con su mensaje', async () => {
    const { controller, updatePatient } = build();

    const response = await controller.updatePatient('p1', { name: 'Firulais Jr.' }, { user: { id: 'u-recep' } } as never);

    expect(updatePatient.execute).toHaveBeenCalledWith('p1', { name: 'Firulais Jr.' }, 'u-recep');
    expect(response).toEqual(success({ id: 'p1', name: 'Firulais Jr.' }, 'Datos del paciente actualizados exitosamente'));
  });

  it('responde 401 sin usuario en la sesión', async () => {
    const { controller } = build();

    await expect(controller.updatePatient('p1', {}, {} as never)).rejects.toBeInstanceOf(ApiException);
  });

  it('valida el id con ParseUUIDPipe', async () => {
    await expect(new ParseUUIDPipe().transform('abc', { type: 'param' })).rejects.toThrow();
  });

  it('acepta los 9 campos editables', async () => {
    const body = {
      name: 'Firulais', speciesId: 'x', breedId: 'y', gender: 'MALE', birthDate: '10-01-2022',
      weightKg: 10, heightCm: 40, reproductiveStatus: 'UNKNOWN', color: null,
    };
    await expect(validateBody(body)).resolves.toBeDefined();
  });

  it.each([['clientId'], ['code'], ['status']])('rechaza con 400 una petición que incluye %s', async (field) => {
    await expect(validateBody({ name: 'Firulais', [field]: 'x' })).rejects.toMatchObject({ status: 400 });
  });
});
