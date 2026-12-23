import { getJson, patchJson, postJson } from '../../infrastructure/api/http-client';

export interface AgendaServiceOption {
  id: string;
  nombre: string;
  duracionMaximaMin: number;
}

export interface ClinicalProcedureSupply {
  productId: string;
  quantity: number;
  product: { id: string; code: string; name: string };
}

export interface ClinicalProcedure {
  id: string;
  procedureTypeId: string;
  servicioId?: string | null;
  name: string;
  description: string | null;
  basePrice: string;
  prerequisites: string | null;
  requiresHospitalization: boolean;
  isActive: boolean;
  procedureType: { id: string; name: string };
  servicio: AgendaServiceOption | null;
  supplies: ClinicalProcedureSupply[];
}

export interface RegisterClinicalProcedureDraft {
  procedureTypeId: string;
  servicioId?: string | null;
  name: string;
  description?: string;
  basePrice: number;
  prerequisites?: string;
  requiresHospitalization: boolean;
  supplies: { productId: string; quantity: number }[];
}

export const proceduresApi = {
  list(servicioId?: string) {
    const query = servicioId ? `?servicioId=${encodeURIComponent(servicioId)}` : '';
    return getJson<ClinicalProcedure[]>(`/procedures${query}`);
  },
  listAgendaServices() {
    return getJson<AgendaServiceOption[]>('/procedures/agenda-services');
  },
  register(draft: RegisterClinicalProcedureDraft) {
    return postJson<ClinicalProcedure, RegisterClinicalProcedureDraft>('/procedures', draft);
  },
  changeStatus(id: string, isActive: boolean) {
    return patchJson<ClinicalProcedure, { isActive: boolean }>(`/procedures/${id}/status`, { isActive });
  },
  deactivate(id: string) {
    return patchJson<ClinicalProcedure, Record<string, never>>(`/procedures/${id}/deactivate`, {});
  },
  activate(id: string) {
    return patchJson<ClinicalProcedure, Record<string, never>>(`/procedures/${id}/activate`, {});
  },
};
