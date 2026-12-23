import { getJson, patchJson, postJson } from '../../../infrastructure/api/http-client';

import type {
  Appointment,
  CancelAppointmentDraft,
  CancelledAppointment,
  ClinicalAttentionContext,
  RegisterClinicalAttentionDraft,
  RegisteredClinicalAttention,
} from './types';

export const appointmentsApi = {
  list() {
    return getJson<Appointment[]>(
      '/scheduling/appointments',
    );
  },

  cancel(id: string, motivo: string) {
    return patchJson<
      CancelledAppointment,
      CancelAppointmentDraft
    >(
      `/scheduling/appointments/${encodeURIComponent(id)}/cancel`,
      { motivo },
    );
  },

  getClinicalAttentionContext(id: string) {
    return getJson<ClinicalAttentionContext>(
      `/scheduling/appointments/${encodeURIComponent(id)}/clinical-attention/context`,
    );
  },

  startClinicalAttention(id: string) {
    return postJson<ClinicalAttentionContext, Record<string, never>>(
      `/scheduling/appointments/${encodeURIComponent(id)}/clinical-attention/start`,
      {},
    );
  },

  registerClinicalAttention(id: string, draft: RegisterClinicalAttentionDraft) {
    return postJson<RegisteredClinicalAttention, RegisterClinicalAttentionDraft>(
      `/scheduling/appointments/${encodeURIComponent(id)}/clinical-attention`,
      draft,
    );
  },
};
