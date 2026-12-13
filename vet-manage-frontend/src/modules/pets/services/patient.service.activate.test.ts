import { describe, expect, it, vi } from 'vitest';
import { patchJson } from '../../../infrastructure/api/http-client';
import { patientApi } from './patient.service';

vi.mock('../../../infrastructure/api/http-client', () => ({ getJson: vi.fn(), patchJson: vi.fn(), postJson: vi.fn() }));

describe('patientApi.activatePatient (HU-11)', () => {
  it('envía PATCH /pets/:id/activate sin cuerpo de datos', async () => {
    await patientApi.activatePatient('pt-9');

    expect(patchJson).toHaveBeenCalledWith('/pets/pt-9/activate', {});
  });
});
