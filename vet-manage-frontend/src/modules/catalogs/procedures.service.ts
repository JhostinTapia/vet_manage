import { getJson, patchJson, postJson } from '../../infrastructure/api/http-client';

export interface ClinicalProcedureSupply {
  productId: string;
  quantity: number;
  product: { id: string; code: string; name: string };
}

export interface ClinicalProcedure {
  id: string;
  procedureTypeId: string;
  name: string;
  description: string | null;
  basePrice: string;
  prerequisites: string | null;
  requiresHospitalization: boolean;
  isActive: boolean;
  procedureType: { id: string; name: string };
  supplies: ClinicalProcedureSupply[];
}

export interface RegisterClinicalProcedureDraft {
  procedureTypeId: string;
  name: string;
  description?: string;
  basePrice: number;
  prerequisites?: string;
  requiresHospitalization: boolean;
  supplies: { productId: string; quantity: number }[];
}

export const proceduresApi = {
  list() {
    return getJson<ClinicalProcedure[]>('/procedures');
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
