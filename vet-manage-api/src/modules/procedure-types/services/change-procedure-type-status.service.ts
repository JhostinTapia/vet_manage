import { Injectable } from '@nestjs/common';
import { ApiException } from '../../../common/errors/api-exception.js';
import type { ProcedureType } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../infrastructure/database/prisma/prisma.service.js';
import { AUDIT_ACTIONS, AUDIT_MODULES } from '../../audit/audit.catalog.js';
import { AuditService } from '../../audit/services/audit.service.js';
import { ProcedureTypesRepository } from '../repositories/procedure-types.repository.js';

export const PROCEDURE_TYPE_STATUS_MESSAGES = {
  notFound: 'Tipo de procedimiento no encontrado',
  inactivated: 'Tipo de procedimiento inactivado correctamente',
  activated: 'Tipo de procedimiento activado correctamente',
  alreadyInactive: 'El tipo de procedimiento ya está inactivo',
  alreadyActive: 'El tipo de procedimiento ya está activo',
} as const;

const statusLabel = (isActive: boolean) => (isActive ? 'Activo' : 'Inactivo');

export type ChangedProcedureTypeStatus = { message: string; procedureType: ProcedureType };

@Injectable()
export class ChangeProcedureTypeStatusService {
  constructor(
    private readonly procedureTypesRepository: ProcedureTypesRepository,
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async execute(id: string, isActive: boolean, actorId: string): Promise<ChangedProcedureTypeStatus> {
    const message = isActive
      ? PROCEDURE_TYPE_STATUS_MESSAGES.activated
      : PROCEDURE_TYPE_STATUS_MESSAGES.inactivated;

    const procedureType = await this.prisma.$transaction(async (tx) => {
      const existing = await this.procedureTypesRepository.findById(id, tx);
      if (!existing) throw ApiException.notFound(PROCEDURE_TYPE_STATUS_MESSAGES.notFound);

      if (existing.isActive === isActive) {
        throw ApiException.conflict(
          isActive
            ? PROCEDURE_TYPE_STATUS_MESSAGES.alreadyActive
            : PROCEDURE_TYPE_STATUS_MESSAGES.alreadyInactive,
        );
      }

      // Actualización condicional: solo cambia si el estado actual sigue siendo el esperado.
      // Evita carrera (dos PATCH simultáneos) -> la 2ª petición no actualiza y recibe 409.
      const changed = await this.procedureTypesRepository.updateStatusIfCurrent(id, existing.isActive, isActive, tx);
      if (changed.count === 0) {
        throw ApiException.conflict(
          isActive
            ? PROCEDURE_TYPE_STATUS_MESSAGES.alreadyActive
            : PROCEDURE_TYPE_STATUS_MESSAGES.alreadyInactive,
        );
      }

      const updated = { ...existing, isActive, updatedAt: new Date() };
      await this.audit.record(tx, {
        actorId,
        action: isActive ? AUDIT_ACTIONS.activate : AUDIT_ACTIONS.inactivate,
        module: AUDIT_MODULES.procedureTypes,
        affectedRecord: updated.name,
        previousValue: { status: statusLabel(existing.isActive) },
        newValue: { status: statusLabel(isActive) },
      });
      return updated;
    });

    return { message, procedureType };
  }
}
