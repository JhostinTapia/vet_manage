import { describe, expect, it, vi } from 'vitest';
import { ApiException } from '../../../common/errors/api-exception.js';
import { GetAppointmentPrescriptionService } from './get-appointment-prescription.service.js';
import { PRESCRIPTION_MESSAGES as M } from './prescription-rules.js';
import { SaveAppointmentPrescriptionService } from './save-appointment-prescription.service.js';

const APPOINTMENT_ID = '11111111-1111-4111-8111-111111111111';
const NOW = new Date('2026-12-17T15:00:00.000Z');

const item = {
  medicationName: 'Meloxicam',
  presentation: 'Suspensión oral',
  concentration: null,
  doseAmount: '0.5',
  doseUnit: 'ML',
  route: 'ORAL',
  frequency: 'Cada 24 horas',
  duration: '5 días',
};

const vet = { id: 'u-vet', person: { firstName: 'Valeria', lastName: 'Vet' } };

function savedPrescription(items = [item]) {
  return {
    id: 'rx-1',
    generalIndications: 'Reposo',
    observations: null,
    createdAt: NOW,
    updatedAt: NOW,
    createdBy: vet,
    updatedBy: null,
    items: items.map((entry, position) => ({
      ...entry,
      id: `it-${position}`,
      position,
      doseAmount: { toString: () => String(entry.doseAmount) },
    })),
  };
}

function appointment(overrides: Record<string, unknown> = {}) {
  return {
    id: APPOINTMENT_ID,
    estado: 'EN_CURSO',
    paciente: { id: 'p-1', name: 'Firulais', client: { id: 'c-1', person: { firstName: 'Ana', lastName: 'Pérez' } } },
    clinicalAttention: null,
    prescription: null,
    ...overrides,
  };
}

function build(current: Record<string, unknown> | null, afterSave: Record<string, unknown> | null = current) {
  const tx = { tag: 'tx' };
  const repository = {
    transaction: vi.fn(async (run: (db: typeof tx) => Promise<unknown>) => run(tx)),
    lockAppointment: vi.fn(async () => undefined),
    findByAppointment: vi.fn().mockResolvedValueOnce(current).mockResolvedValueOnce(afterSave),
    save: vi.fn(async () => undefined),
  };
  return {
    tx,
    repository,
    save: new SaveAppointmentPrescriptionService(repository as never),
    get: new GetAppointmentPrescriptionService(repository as never),
  };
}

async function rejection(promise: Promise<unknown>) {
  const error = await promise.catch((cause: unknown) => cause);
  expect(error).toBeInstanceOf(ApiException);
  return error as ApiException;
}

describe('SaveAppointmentPrescriptionService (HU-34)', () => {
  it('registra la receta de la atención en curso con el veterinario y la fecha de emisión (Esc. 1 y 2)', async () => {
    const ctx = build(appointment(), appointment({ prescription: savedPrescription() }));

    const view = await ctx.save.save(APPOINTMENT_ID, { generalIndications: 'Reposo', items: [item] }, 'u-vet', NOW);

    expect(ctx.repository.lockAppointment).toHaveBeenCalledWith(APPOINTMENT_ID, ctx.tx);
    expect(ctx.repository.save).toHaveBeenCalledWith(
      { id: APPOINTMENT_ID, patientId: 'p-1', prescriptionId: null },
      {
        generalIndications: 'Reposo',
        observations: null,
        items: [{ ...item, doseAmount: 0.5 }],
      },
      'u-vet',
      NOW,
      ctx.tx,
    );
    expect(view.editable).toBe(true);
    expect(view.prescription).toMatchObject({
      issuedAtLabel: '17-12-2026 10:00',
      issuedBy: { id: 'u-vet', name: 'Valeria Vet' },
      items: [{ medicationName: 'Meloxicam', doseAmount: 0.5, doseUnit: 'ML', route: 'ORAL' }],
    });
  });

  it('actualiza la receta existente reemplazando el listado (Esc. 3, 5 y 6)', async () => {
    const existing = appointment({ prescription: savedPrescription([item, { ...item, medicationName: 'Omeprazol' }]) });
    const ctx = build(existing, appointment({ prescription: savedPrescription([item]) }));

    const view = await ctx.save.save(APPOINTMENT_ID, { items: [item] }, 'u-vet', NOW);

    expect(ctx.repository.save).toHaveBeenCalledWith(
      { id: APPOINTMENT_ID, patientId: 'p-1', prescriptionId: 'rx-1' },
      expect.objectContaining({ items: [expect.objectContaining({ medicationName: 'Meloxicam' })] }),
      'u-vet',
      NOW,
      ctx.tx,
    );
    expect(view.prescription?.items).toHaveLength(1);
  });

  it.each([
    [{ estado: 'FINALIZADA' }, M.readOnly, 'PRESCRIPTION_READ_ONLY'],
    [{ clinicalAttention: { id: 'att-1' } }, M.readOnly, 'PRESCRIPTION_READ_ONLY'],
    [{ estado: 'CONFIRMADA' }, M.notInCourse, 'PRESCRIPTION_INVALID_STATE'],
    [{ estado: 'CANCELADA' }, M.notInCourse, 'PRESCRIPTION_INVALID_STATE'],
  ])('bloquea la edición cuando la atención no está en curso (Esc. 4) %#', async (overrides, message, code) => {
    const ctx = build(appointment(overrides));

    const error = await rejection(ctx.save.save(APPOINTMENT_ID, { items: [item] }, 'u-vet', NOW));

    expect(error).toMatchObject({ message, statusCode: 409, code });
    expect(ctx.repository.save).not.toHaveBeenCalled();
  });

  it('valida antes de abrir la transacción', async () => {
    const ctx = build(appointment());

    const error = await rejection(ctx.save.save(APPOINTMENT_ID, { items: [] }, 'u-vet', NOW));

    expect(error.message).toBe(M.itemsRequired);
    expect(ctx.repository.transaction).not.toHaveBeenCalled();
  });

  it('responde 404 si la cita no existe o el id no es válido', async () => {
    expect((await rejection(build(null).save.save(APPOINTMENT_ID, { items: [item] }, 'u-vet'))).statusCode).toBe(404);
    expect((await rejection(build(null).save.save('abc', { items: [item] }, 'u-vet'))).message).toBe(M.notFound);
  });
});

describe('GetAppointmentPrescriptionService (HU-34)', () => {
  it('devuelve la receta en solo lectura cuando la atención ya fue finalizada (Esc. 4)', async () => {
    const ctx = build(appointment({ estado: 'FINALIZADA', clinicalAttention: { id: 'att-1' }, prescription: savedPrescription() }));

    const view = await ctx.get.get(APPOINTMENT_ID);

    expect(view).toMatchObject({
      editable: false,
      readOnlyReason: M.readOnly,
      clinicalAttentionId: 'att-1',
      patient: { id: 'p-1', name: 'Firulais' },
      client: { id: 'c-1', name: 'Ana Pérez' },
      prescription: { id: 'rx-1', generalIndications: 'Reposo', updatedBy: null, updatedAtLabel: null },
    });
  });

  it('devuelve prescription = null cuando la cita aún no tiene receta', async () => {
    const view = await build(appointment()).get.get(APPOINTMENT_ID);
    expect(view).toMatchObject({ editable: true, readOnlyReason: null, prescription: null });
  });

  it('responde 404 si la cita no existe', async () => {
    expect((await rejection(build(null).get.get(APPOINTMENT_ID))).statusCode).toBe(404);
  });
});
