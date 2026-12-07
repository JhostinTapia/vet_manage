import { Injectable } from '@nestjs/common';
import { ApiException } from '../../../../common/errors/api-exception.js';
import { BranchRepository } from '../repositories/branch.repository.js';
import { BRANCH_MESSAGES, type BranchInput, validateBranchInput } from './branch-input.js';

@Injectable()
export class ModifyBranchService {
  constructor(private readonly repository: BranchRepository) {}

  async modify(id: string, input: BranchInput) {
    const validation = validateBranchInput(input);
    if (!validation.valid) {
      const messages = Object.values(validation.errors);
      throw new ApiException(messages[0] ?? BRANCH_MESSAGES.invalid, 400, messages, 'BRANCH_INVALID');
    }

    try {
      return await this.repository.updateManagedBranch(id, validation.value);
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'code' in error) {
        if (error.code === 'P2002') {
          throw new ApiException(BRANCH_MESSAGES.duplicated, 409, [BRANCH_MESSAGES.duplicated], 'BRANCH_DUPLICATED');
        }
        if (error.code === 'P2025') {
          throw new ApiException('La sucursal no existe', 404, [], 'BRANCH_NOT_FOUND');
        }
      }
      throw error;
    }
  }
}
