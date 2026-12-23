import { describe, expect, it, vi, beforeEach } from 'vitest';
import { ClinicalAttentionService } from './clinical-attention.service.js';

const contextConfirmed = {
  id: '11111111-1111-1111-1111-111111111111',
  estado: 'CONFIRMADA',
  fechaHora: new Date('2026-12-16T10:00:00Z'),
  pacienteId: 'p1',
  paciente: {
    id: 'p1', name: 'Luna', status: 'ACTIVE', clientId: 'c1',
    client: { id: 'c1', status: 'ACTIVE', person: { firstName: 'Ana', lastName: 'Lopez' } },
    clinicalHistory: { id: 'h1', historyNumber: 'HC-000001' },
  },
  clinicalAttention: null,
};

function makeRepo(overrides: Record<string, unknown> = {}) {
  return {
    transaction: vi.fn(async (fn: any) => fn({})),
    lockAppointment: vi.fn().mockResolvedValue(undefined),
    findContext: vi.fn().mockResolvedValue(contextConfirmed),
    setStatus: vi.fn().mockResolvedValue(true),
    createAttention: vi.fn().mockResolvedValue({
      id: 'a1', appointmentId: contextConfirmed.id, patientId: 'p1', clientId: 'c1', clinicalHistoryId: 'h1',
      reasonForVisit: 'Malestar desde ayer', diagnosis: 'Gastroenteritis aguda probable', observations: null,
      createdByUserId: 'vet1', createdAt: new Date('2026-12-16T15:00:00Z'),
    }),
    ...overrides,
  };
}

describe('ClinicalAttentionService', () => {
  let repo: ReturnType<typeof makeRepo>;
  let service: ClinicalAttentionService;

  beforeEach(() => {
    repo = makeRepo();
    service = new ClinicalAttentionService(repo as any);
  });

  it('start: cambia CONFIRMADA a EN_CURSO', async () => {
    repo.findContext
      .mockResolvedValueOnce(contextConfirmed)
      .mockResolvedValueOnce({ ...contextConfirmed, estado: 'EN_CURSO' });
    const result = await service.start(contextConfirmed.id, 'vet1');
    expect(repo.setStatus).toHaveBeenCalledWith(contextConfirmed.id, 'CONFIRMADA', 'EN_CURSO', 'vet1', expect.any(Date), {});
    expect(result.appointmentStatus).toBe('EN_CURSO');
  });

  it('start: rechaza cita no confirmada', async () => {
    repo.findContext.mockResolvedValue({ ...contextConfirmed, estado: 'PROGRAMADA' });
    await expect(service.start(contextConfirmed.id, 'vet1')).rejects.toMatchObject({ message: "Solo se puede registrar atención de una cita en estado 'En Curso'" });
  });

  it('register: guarda y finaliza cita', async () => {
    repo.findContext.mockResolvedValue({ ...contextConfirmed, estado: 'EN_CURSO' });
    const result = await service.register(contextConfirmed.id, {
      reasonForVisit: 'Malestar desde ayer',
      diagnosis: 'Gastroenteritis aguda probable',
      observations: '',
    } as any, 'vet1');
    expect(repo.createAttention).toHaveBeenCalled();
    expect(repo.setStatus).toHaveBeenCalledWith(contextConfirmed.id, 'EN_CURSO', 'FINALIZADA', 'vet1', expect.any(Date), {});
    expect(result.appointmentStatus).toBe('FINALIZADA');
  });

  it('register: bloquea razón vacía', async () => {
    await expect(service.register(contextConfirmed.id, { reasonForVisit: '', diagnosis: 'Diag valido' } as any, 'vet1'))
      .rejects.toMatchObject({ message: 'La razón de cita es obligatoria' });
  });

  it('register: bloquea diagnóstico vacío', async () => {
    await expect(service.register(contextConfirmed.id, { reasonForVisit: 'Malestar desde ayer', diagnosis: '' } as any, 'vet1'))
      .rejects.toMatchObject({ message: 'El diagnóstico es obligatorio' });
  });

  it('register: bloquea razón corta/larga', async () => {
    await expect(service.register(contextConfirmed.id, { reasonForVisit: 'corta', diagnosis: 'Diagnostico valido' } as any, 'vet1'))
      .rejects.toMatchObject({ message: 'Limite de caracteres superado en Razón de cita' });
  });

  it('register: bloquea observaciones > 100 palabras', async () => {
    const observations = Array(101).fill('palabra').join(' ');
    await expect(service.register(contextConfirmed.id, { reasonForVisit: 'Malestar desde ayer', diagnosis: 'Diagnostico valido', observations } as any, 'vet1'))
      .rejects.toMatchObject({ message: 'Máximo 100 palabras' });
  });

  it('register: bloquea paciente inactivo', async () => {
    repo.findContext.mockResolvedValue({ ...contextConfirmed, estado: 'EN_CURSO', paciente: { ...contextConfirmed.paciente, status: 'INACTIVE' } });
    await expect(service.register(contextConfirmed.id, { reasonForVisit: 'Malestar desde ayer', diagnosis: 'Diagnostico valido' } as any, 'vet1'))
      .rejects.toMatchObject({ message: 'No es posible registrar atención de un paciente inactivo' });
  });

  it('register: bloquea cita no en curso', async () => {
    repo.findContext.mockResolvedValue({ ...contextConfirmed, estado: 'CONFIRMADA' });
    await expect(service.register(contextConfirmed.id, { reasonForVisit: 'Malestar desde ayer', diagnosis: 'Diagnostico valido' } as any, 'vet1'))
      .rejects.toMatchObject({ message: "Solo se puede registrar atención de una cita en estado 'En Curso'" });
  });

  it('register: bloquea duplicado', async () => {
    repo.findContext.mockResolvedValue({ ...contextConfirmed, estado: 'FINALIZADA', clinicalAttention: { id: 'att1' } });
    await expect(service.register(contextConfirmed.id, { reasonForVisit: 'Malestar desde ayer', diagnosis: 'Diagnostico valido' } as any, 'vet1'))
      .rejects.toMatchObject({ message: "La cita ya tiene una atención registrada, puede 'Corregir' para modificarla" });
  });

  it('register: bloquea sin historia clínica', async () => {
    repo.findContext.mockResolvedValue({ ...contextConfirmed, estado: 'EN_CURSO', paciente: { ...contextConfirmed.paciente, clinicalHistory: null } });
    await expect(service.register(contextConfirmed.id, { reasonForVisit: 'Malestar desde ayer', diagnosis: 'Diagnostico valido' } as any, 'vet1'))
      .rejects.toMatchObject({ message: 'Debe registrar la historia clínica del paciente antes de registrar la atención clínica' });
  });

  it('register: concurrencia cuando no actualiza estado', async () => {
    repo.findContext.mockResolvedValue({ ...contextConfirmed, estado: 'EN_CURSO' });
    repo.setStatus.mockResolvedValue(false);
    await expect(service.register(contextConfirmed.id, { reasonForVisit: 'Malestar desde ayer', diagnosis: 'Diagnostico valido' } as any, 'vet1'))
      .rejects.toMatchObject({ message: 'La atención fue modificada por otro usuario. Recargue la información' });
  });
});
