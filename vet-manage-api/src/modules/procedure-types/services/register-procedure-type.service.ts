import { Injectable } from '@nestjs/common';
import type { ProcedureType } from '../../../generated/prisma/client.js';
import { ApiException } from '../../../common/errors/api-exception.js';
import { PrismaService } from '../../../infrastructure/database/prisma/prisma.service.js';
import { AUDIT_ACTIONS, AUDIT_MODULES } from '../../audit/audit.catalog.js';
import { AuditService } from '../../audit/services/audit.service.js';
import { RegisterProcedureTypeDto } from '../dtos/register-procedure-type.dto.js';
import { ProcedureTypesRepository } from '../repositories/procedure-types.repository.js';

const isUniqueViolation = (error: unknown) =>
  typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002';

@Injectable()
export class RegisterProcedureTypeService {
  constructor(
    private readonly procedureTypesRepository: ProcedureTypesRepository,
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async execute(dto: RegisterProcedureTypeDto, actorId: string): Promise<ProcedureType> {
    const name = dto.name?.trim();
    if (!name) throw ApiException.badRequest('El nombre es obligatorio');

    const duplicateMessage = `La categoría "${name}" ya existe`;
    if (await this.procedureTypesRepository.findByName(name)) {
      throw ApiException.conflict(duplicateMessage);
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const created = await this.procedureTypesRepository.create(
          { name, description: dto.description },
          tx,
        );
        await this.audit.record(tx, {
          actorId,
          action: AUDIT_ACTIONS.register,
          module: AUDIT_MODULES.procedureTypes,
          affectedRecord: created.name,
        });
        return created;
      });
    } catch (error) {
      if (isUniqueViolation(error)) throw ApiException.conflict(duplicateMessage);
      throw error;
    }
  }
}
