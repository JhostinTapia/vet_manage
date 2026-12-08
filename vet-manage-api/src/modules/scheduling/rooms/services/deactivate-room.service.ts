import { Injectable } from '@nestjs/common';
import { ApiException } from '../../../../common/errors/api-exception.js';
import { RoomRepository } from '../repositories/room.repository.js';
import { ROOM_MESSAGES, validateRoomId } from './room-input.js';

// Dar de baja un consultorio lo deja inactivo: no se ofrece al agendar nuevas citas,
// pero las citas ya registradas conservan su asignación porque la sala no se elimina.
@Injectable()
export class DeactivateRoomService {
  constructor(private readonly repository: RoomRepository) {}

  async deactivate(id: unknown) {
    const room = validateRoomId(id);
    if (!room.valid) {
      throw new ApiException(room.error, 400, [room.error], 'ROOM_DEACTIVATE_INVALID');
    }

    const changed = await this.repository.setStatus(room.value, false);
    if (changed === 0) {
      const current = await this.repository.findById(room.value);
      if (!current) throw this.notFound();
      throw new ApiException(
        ROOM_MESSAGES.alreadyInactive,
        409,
        [ROOM_MESSAGES.alreadyInactive],
        'ROOM_ALREADY_INACTIVE',
      );
    }

    const updated = await this.repository.findById(room.value);
    if (!updated) throw this.notFound();
    return updated;
  }

  private notFound() {
    return new ApiException(ROOM_MESSAGES.roomNotFound, 404, [ROOM_MESSAGES.roomNotFound], 'ROOM_NOT_FOUND');
  }
}
