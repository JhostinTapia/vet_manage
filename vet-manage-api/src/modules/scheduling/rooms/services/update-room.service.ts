import { Injectable } from '@nestjs/common';
import { ApiException } from '../../../../common/errors/api-exception.js';
import { RoomRepository } from '../repositories/room.repository.js';
import { ROOM_MESSAGES, type RoomNameInput, validateRoomId, validateRoomName } from './room-input.js';

@Injectable()
export class UpdateRoomService {
  constructor(private readonly repository: RoomRepository) {}

  // Cambia el nombre de un consultorio sin cambiar su id: las citas asignadas conservan el vínculo.
  async update(id: unknown, input: RoomNameInput) {
    const room = validateRoomId(id);
    if (!room.valid) throw this.invalid(room.error);

    const name = validateRoomName(input.nombre);
    if (!name.valid) throw this.invalid(name.error);

    try {
      return await this.repository.transaction(async (db) => {
        const current = await this.repository.findById(room.value, db);
        if (!current) throw this.notFound();

        await this.repository.lockName(current.sucursalId, name.value, db);
        const duplicated = await this.repository.findByNameInBranch(
          current.sucursalId,
          name.value,
          db,
          current.id,
        );
        if (duplicated) throw this.duplicated();

        return this.repository.updateName(current.id, name.value, db);
      });
    } catch (error) {
      // El índice único (sucursal, nombre) también rechaza un nombre repetido exacto.
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
        throw this.duplicated();
      }
      throw error;
    }
  }

  private invalid(message: string) {
    return new ApiException(message, 400, [message], 'ROOM_UPDATE_INVALID');
  }

  private notFound() {
    return new ApiException(ROOM_MESSAGES.roomNotFound, 404, [ROOM_MESSAGES.roomNotFound], 'ROOM_NOT_FOUND');
  }

  private duplicated() {
    return new ApiException(ROOM_MESSAGES.duplicated, 409, [ROOM_MESSAGES.duplicated], 'ROOM_DUPLICATED');
  }
}
