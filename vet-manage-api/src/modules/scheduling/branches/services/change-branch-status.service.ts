import { Injectable } from '@nestjs/common';
import { ApiException } from '../../../../common/errors/api-exception.js';
import { BranchRepository } from '../repositories/branch.repository.js';

export const BRANCH_STATUS_MESSAGES = {
  notFound: 'La sucursal no existe',
  alreadyInactive: 'La sucursal ya está inactiva',
} as const;

@Injectable()
export class ChangeBranchStatusService {
  constructor(private readonly repository: BranchRepository) {}

  async deactivate(id: string) {
    const { count } = await this.repository.deactivate(id);
    if (count === 0) {
      const current = await this.repository.findManagedBranchById(id);
      if (!current) {
        throw new ApiException(BRANCH_STATUS_MESSAGES.notFound, 404, [], 'BRANCH_NOT_FOUND');
      }
      throw new ApiException(BRANCH_STATUS_MESSAGES.alreadyInactive, 409, [], 'BRANCH_ALREADY_INACTIVE');
    }

    const branch = await this.repository.findManagedBranchById(id);
    if (!branch) {
      throw new ApiException(BRANCH_STATUS_MESSAGES.notFound, 404, [], 'BRANCH_NOT_FOUND');
    }
    return branch;
  }
}
