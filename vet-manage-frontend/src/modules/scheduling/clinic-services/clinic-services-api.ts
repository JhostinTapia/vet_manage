import { postJson } from '../../../infrastructure/api/http-client';
import type { ClinicService, ClinicServiceDraft } from './types';

export const clinicServicesApi = {
  register(draft: ClinicServiceDraft) {
    return postJson<ClinicService, ClinicServiceDraft>('/scheduling/clinic-services', draft);
  },
};
