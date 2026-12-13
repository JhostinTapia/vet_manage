import { describe, expect, it, vi } from 'vitest';
import { ListVaccinationChangesService } from './list-vaccination-changes.service.js';

const record = {
  id: 'c-1',
  field: 'lot',
  previousValue: 'A123',
  newValue: 'B456',
  changedAt: new Date('2026-12-02T15:30:00.000Z'),
  changedBy: { id: 'u-vet', person: { firstName: 'Valeria', lastName: 'Veterinaria QA' } },
};

describe('ListVaccinationChangesService (HU-22)', () => {
  it('lista el historial con etiqueta, valores, usuario y fecha/hora de la clínica', async () => {
    const vaccinations = {
      findByIdAndPatient: vi.fn(async () => ({ id: 'v-1' })),
      listChanges: vi.fn(async () => [record]),
    };
    const service = new ListVaccinationChangesService(vaccinations as never);

    const items = await service.list('p1', 'v-1');

    expect(vaccinations.findByIdAndPatient).toHaveBeenCalledWith('v-1', 'p1');
    expect(vaccinations.listChanges).toHaveBeenCalledWith('v-1');
    expect(items).toEqual([{
      id: 'c-1',
      field: 'lot',
      fieldLabel: 'Lote',
      previousValue: 'A123',
      newValue: 'B456',
      changedBy: { id: 'u-vet', fullName: 'Valeria Veterinaria QA' },
      changedAt: '2026-12-02T15:30:00.000Z',
      changedAtLabel: '02-12-2026 10:30',
    }]);
  });

  it('responde 404 si la vacunación no existe o es de otro paciente', async () => {
    const service = new ListVaccinationChangesService({ findByIdAndPatient: vi.fn(async () => null) } as never);

    await expect(service.list('p1', 'v-1')).rejects.toMatchObject({ statusCode: 404, message: 'Vacunación no encontrada' });
  });
});
