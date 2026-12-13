import { describe, expect, it, vi } from 'vitest';
import { ListPatientVaccinationsService } from './list-patient-vaccinations.service.js';

const record = {
  id: 'v-1',
  vaccineId: 'static-rabia',
  vaccineName: 'Rabia',
  laboratory: 'Zoetis',
  lot: 'A123',
  doseAmount: 2.5,
  doseUnit: 'ML',
  applicationDate: new Date(Date.UTC(2026, 4, 15)),
  nextDoseDate: new Date(Date.UTC(2027, 4, 15)),
  observations: null,
  status: 'ACTIVE',
  voidReason: null,
  voidedAt: null,
  voidedBy: null,
  createdAt: new Date('2026-05-15T16:30:00.000Z'),
  appliedBy: { id: 'u-vet', person: { firstName: 'Valeria', lastName: 'Veterinaria QA' } },
};

describe('ListPatientVaccinationsService (HU-21)', () => {
  it('lista las vacunaciones del paciente con fechas DD-MM-AAAA, dosis legible y responsable', async () => {
    const vaccinations = { listByPatient: vi.fn(async () => [record]) };
    const patients = { findById: vi.fn(async () => ({ id: 'p1' })) };
    const service = new ListPatientVaccinationsService(vaccinations as never, patients as never);

    const items = await service.list('p1');

    expect(vaccinations.listByPatient).toHaveBeenCalledWith('p1');
    expect(items).toEqual([{
      id: 'v-1',
      vaccineId: 'static-rabia',
      vaccineName: 'Rabia',
      laboratory: 'Zoetis',
      lot: 'A123',
      dose: '2,5 ml',
      doseAmount: 2.5,
      doseUnit: 'ML',
      applicationDate: '15-05-2026',
      nextDoseDate: '15-05-2027',
      observations: null,
      status: 'ACTIVE',
      voidReason: null,
      voidedAt: null,
      voidedBy: null,
      appliedBy: { id: 'u-vet', fullName: 'Valeria Veterinaria QA' },
      registeredAt: '2026-05-15T16:30:00.000Z',
    }]);
  });

  it('responde 404 si el paciente no existe', async () => {
    const service = new ListPatientVaccinationsService({ listByPatient: vi.fn() } as never, { findById: vi.fn(async () => null) } as never);

    await expect(service.list('p1')).rejects.toMatchObject({ statusCode: 404, message: 'Paciente no encontrado' });
  });

  it('incluye estado y datos de anulación en la consulta', async () => {
    const voidedAt = new Date('2026-06-01T16:30:00.000Z');
    const voidedRecord = {
      ...record,
      status: 'VOIDED',
      voidReason: 'Lote contaminado',
      voidedAt,
      voidedBy: { id: 'u-admin', person: { firstName: 'Mateo', lastName: 'Técnico' } },
    };
    const service = new ListPatientVaccinationsService(
      { listByPatient: vi.fn(async () => [voidedRecord]) } as never,
      { findById: vi.fn(async () => ({ id: 'p1' })) } as never,
    );

    await expect(service.list('p1')).resolves.toMatchObject([{
      status: 'VOIDED',
      voidReason: 'Lote contaminado',
      voidedAt: voidedAt.toISOString(),
      voidedBy: { id: 'u-admin', fullName: 'Mateo Técnico' },
    }]);
  });
});
