import { describe, expect, it, vi } from 'vitest';
import { ApiException } from '../../../../common/errors/api-exception.js';
import type { PatientSearchRecord } from '../../repositories/patient.repository.js';
import { FindPatientService } from './find-patient.service.js';

const record: PatientSearchRecord = {
  id: '123e4567-e89b-12d3-a456-426614174010',
  code: 'PAC-000001',
  name: 'Luna',
  gender: 'FEMALE',
  birthDate: new Date('2023-05-10T00:00:00.000Z'),
  weightKg: 14.5 as never,
  heightCm: 48 as never,
  reproductiveStatus: 'NEUTERED',
  color: 'Dorado',
  status: 'ACTIVE',
  deactivatedAt: null,
  deactivationReason: null,
  deactivatedBy: null,
  createdAt: new Date('2026-11-19T12:00:00.000Z'),
  client: {
    status: 'ACTIVE',
    person: { identification: '0961441234', firstName: 'Ana', lastName: 'Pérez' },
  },
  species: { id: 'sp-1', name: 'Canino' },
  breed: { id: 'br-1', name: 'Labrador' },
};

describe('FindPatientService', () => {
  it('devuelve el paciente mapeado con la forma de PatientSearchItem', async () => {
    const repo = { findRecordById: vi.fn(async () => record) };
    const service = new FindPatientService(repo as never);

    const result = await service.findById(record.id);

    expect(repo.findRecordById).toHaveBeenCalledWith(record.id);
    expect(result).toEqual({
      id: record.id,
      code: 'PAC-000001',
      name: 'Luna',
      gender: 'FEMALE',
      birthDate: '10-05-2023',
      weightKg: 14.5,
      heightCm: 48,
      reproductiveStatus: 'NEUTERED',
      color: 'Dorado',
      status: 'ACTIVE',
      deactivatedAt: null,
      deactivationReason: null,
      deactivatedBy: null,
      client: {
        firstName: 'Ana',
        lastName: 'Pérez',
        identification: '0961441234',
        status: 'ACTIVE',
      },
      species: { id: 'sp-1', name: 'Canino' },
      breed: { id: 'br-1', name: 'Labrador' },
    });
  });

  it('lanza 404 «Paciente no encontrado» cuando no existe', async () => {
    const repo = { findRecordById: vi.fn(async () => null) };
    const service = new FindPatientService(repo as never);

    await expect(service.findById('123e4567-e89b-12d3-a456-426614174999')).rejects.toSatisfy(
      (error: unknown) =>
        error instanceof ApiException &&
        error.statusCode === 404 &&
        error.message === 'Paciente no encontrado',
    );
  });
});
