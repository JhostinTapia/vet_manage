import { getJson, patchJson, postJson } from '../../infrastructure/api/http-client';

export interface ProcedureType {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RegisterProcedureTypeDraft {
  name: string;
  description?: string;
}

export const procedureTypesApi = {
  list() {
    return getJson<ProcedureType[]>('/procedure-types');
  },
  listActive() {
    return getJson<Pick<ProcedureType, 'id' | 'name'>[]>('/procedure-types/active');
  },
  register(draft: RegisterProcedureTypeDraft) {
    return postJson<ProcedureType, RegisterProcedureTypeDraft>('/procedure-types', draft);
  },
  changeStatus(id: string, isActive: boolean) {
    return patchJson<ProcedureType, { isActive: boolean }>(`/procedure-types/${id}/status`, { isActive });
  },
  inactivate(id: string) {
    return patchJson<ProcedureType, Record<string, never>>(`/procedure-types/${id}/inactivate`, {});
  },
  activate(id: string) {
    return patchJson<ProcedureType, Record<string, never>>(`/procedure-types/${id}/activate`, {});
  },
};
