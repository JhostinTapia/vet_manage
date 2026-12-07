import { getJson, postJson } from '../../../infrastructure/api/http-client';
import type { Branch, RoomDraft, RoomRecord } from '../types';

export const roomsApi = {
  // Solo devuelve sucursales activas con sus salas activas.
  listActiveBranches() {
    return getJson<Branch[]>('/scheduling/branches');
  },
  register(draft: RoomDraft) {
    return postJson<RoomRecord, RoomDraft>('/scheduling/rooms', draft);
  },
};
