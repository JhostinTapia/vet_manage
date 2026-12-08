import { Injectable } from '@nestjs/common';
import { ApiException } from '../../../../common/errors/api-exception.js';
import { RoomRepository } from '../repositories/room.repository.js';
import { ROOM_MESSAGES, type RoomInput, validateRoomInput } from './room-input.js';

@Injectable()
export class RegisterRoomService {
  constructor(private readonly repository: RoomRepository) {}

  async register(input: RoomInput) {
    const validation = validateRoomInput(input);
    if (!validation.valid) {
      const messages = Object.values(validation.errors);
      throw new ApiException(messages[0] ?? ROOM_MESSAGES.invalid, 400, messages, 'ROOM_INVALID');
    }

    const data = validation.value;
    try {
      return await this.repository.transaction(async (db) => {
        const branch = await this.repository.findBranch(data.sucursalId, db);
        if (!branch) throw this.branchNotFound();
        if (!branch.estado) throw this.branchInactive();

        await this.repository.lockName(data.sucursalId, data.nombre, db);
        if (await this.repository.findByNameInBranch(data.sucursalId, data.nombre, db)) throw this.duplicated();

        return this.repository.create(data, db);
      });
    } catch (error) {
      // El índice único (sucursal, nombre) también rechaza un nombre repetido exacto.
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
        throw this.duplicated();
      }
      throw error;
    }
  }

  private duplicated() {
    return new ApiException(ROOM_MESSAGES.duplicated, 409, [ROOM_MESSAGES.duplicated], 'ROOM_DUPLICATED');
  }

  private branchNotFound() {
    return new ApiException(ROOM_MESSAGES.branchNotFound, 404, [ROOM_MESSAGES.branchNotFound], 'ROOM_BRANCH_NOT_FOUND');
  }

  private branchInactive() {
    return new ApiException(ROOM_MESSAGES.branchInactive, 409, [ROOM_MESSAGES.branchInactive], 'ROOM_BRANCH_INACTIVE');
  }
}
