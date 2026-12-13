import { getJson, postJson } from '../../../infrastructure/api/http-client';
import type { ClinicalHistory, ClinicalHistoryView, CorrectClinicalHistoryDraft, RegisterClinicalHistoryDraft } from '../types';

export const clinicalHistoryApi = {
  getByPatient(patientId: string) {
    return getJson<ClinicalHistoryView>(`/pets/${patientId}/clinical-history`);
  },
  register(patientId: string, draft: RegisterClinicalHistoryDraft) {
    return postJson<ClinicalHistory, RegisterClinicalHistoryDraft>(`/pets/${patientId}/clinical-history`, draft);
  },
  correct(patientId: string, draft: CorrectClinicalHistoryDraft) {
    return postJson<ClinicalHistory, CorrectClinicalHistoryDraft>(`/pets/${patientId}/clinical-history/corrections`, draft);
  },
};
