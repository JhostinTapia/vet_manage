import { getJson, patchJson, postJson } from '../../../infrastructure/api/http-client';
import type { Branch, RoomBranch, RoomDraft, RoomNameDraft, RoomRecord } from '../types';

export const roomsApi = {
  // Solo devuelve sucursales activas con sus salas activas.
  listActiveBranches() {
    return getJson<Branch[]>('/scheduling/branches');
  },
  register(draft: RoomDraft) {
    return postJson<RoomRecord, RoomDraft>('/scheduling/rooms', draft);
  },
  // Sucursales para el selector del listado de consultorios.
  listBranches() {
    return getJson<RoomBranch[]>('/scheduling/rooms/branches');
  },
  // Consultorios de una sucursal, activos e inactivos.
  listByBranch(sucursalId: string) {
    const query = new URLSearchParams({ sucursalId });
    return getJson<RoomRecord[]>(`/scheduling/rooms?${query.toString()}`);
  },
  // Consultorio por id, para precargar la edición.
  getById(id: string) {
    return getJson<RoomRecord>(`/scheduling/rooms/${id}`);
  },
  // Cambia el nombre conservando el vínculo del consultorio con sus citas.
  update(id: string, draft: RoomNameDraft) {
    return patchJson<RoomRecord, RoomNameDraft>(`/scheduling/rooms/${id}`, draft);
  },
  // Da de baja el consultorio sin eliminarlo, para conservar las citas registradas.
  deactivate(id: string) {
    return patchJson<RoomRecord, { estadoEsperado: boolean }>(`/scheduling/rooms/${id}/deactivate`, { estadoEsperado: true });
  },
};
