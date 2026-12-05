import { getJson, postJson } from '../../../infrastructure/api/http-client';
import type { ClinicService, ClinicServiceCatalogItem, ClinicServiceDraft, ClinicServiceStatusFilter } from './types';

export const clinicServicesApi = {
  list(filter: { nombre?: string; estado?: ClinicServiceStatusFilter } = {}) {
    const query = new URLSearchParams();
    if (filter.nombre?.trim()) query.set('nombre', filter.nombre.trim());
    if (filter.estado && filter.estado !== 'TODOS') query.set('estado', filter.estado);
    const qs = query.toString();
    return getJson<ClinicServiceCatalogItem[]>(`/scheduling/clinic-services${qs ? `?${qs}` : ''}`);
  },
  register(draft: ClinicServiceDraft) {
    return postJson<ClinicService, ClinicServiceDraft>('/scheduling/clinic-services', draft);
  },
};
