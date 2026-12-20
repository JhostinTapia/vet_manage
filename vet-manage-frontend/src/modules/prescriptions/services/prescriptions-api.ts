import { getBlob, getJson, putJson } from '../../../infrastructure/api/http-client';
import type { PrescriptionView, SavePrescriptionDraft } from '../types';

const path = (appointmentId: string) => `/scheduling/appointments/${encodeURIComponent(appointmentId)}/prescription`;

export const prescriptionsApi = {
  get(appointmentId: string) {
    return getJson<PrescriptionView>(path(appointmentId));
  },

  save(appointmentId: string, draft: SavePrescriptionDraft) {
    return putJson<PrescriptionView, SavePrescriptionDraft>(path(appointmentId), draft);
  },

  // HU-36: PDF de la receta guardada.
  downloadPdf(appointmentId: string) {
    return getBlob(`${path(appointmentId)}/pdf`);
  },
};
