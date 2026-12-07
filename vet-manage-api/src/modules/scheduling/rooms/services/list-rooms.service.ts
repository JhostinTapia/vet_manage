import { Injectable } from '@nestjs/common';
import { ApiException } from '../../../../common/errors/api-exception.js';
import { RoomRepository } from '../repositories/room.repository.js';
import { ROOM_MESSAGES, validateBranchId } from './room-input.js';

@Injectable()
export class ListRoomsService {
  constructor(private readonly repository: RoomRepository) {}

  // Sucursales disponibles en el selector del listado de consultorios.
  listBranches() {
    return this.repository.listBranches();
  }

  // Consulta los consultorios de una sucursal; la sucursal debe existir aunque esté inactiva.
  async list(sucursalId: unknown) {
    const branch = validateBranchId(sucursalId);
    if (!branch.valid) {
      throw new ApiException(branch.error, 400, [branch.error], 'ROOM_LIST_INVALID');
    }

    if (!(await this.repository.findBranch(branch.value))) {
      throw new ApiException(ROOM_MESSAGES.branchNotFound, 404, [ROOM_MESSAGES.branchNotFound], 'ROOM_BRANCH_NOT_FOUND');
    }

    return this.repository.listByBranch(branch.value);
  }
}
