import { getJson, postJson } from '../../../infrastructure/api/http-client';
import type { Branch, RoomBranch, RoomDraft, RoomRecord } from '../types';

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
};
