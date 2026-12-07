import { Injectable } from '@nestjs/common';
import { ApiException } from '../../../../common/errors/api-exception.js';
import { BranchRepository } from '../repositories/branch.repository.js';

export const BRANCH_CONSULT_MESSAGES = {
  notFound: 'La sucursal no existe',
} as const;

@Injectable()
export class ConsultBranchesService {
  constructor(private readonly repository: BranchRepository) {}

  list() {
    return this.repository.findManagedBranches();
  }

  async detail(id: string) {
    const branch = await this.repository.findManagedBranchById(id);
    if (!branch) {
      throw new ApiException(BRANCH_CONSULT_MESSAGES.notFound, 404, [], 'BRANCH_NOT_FOUND');
    }
    return branch;
  }
}
