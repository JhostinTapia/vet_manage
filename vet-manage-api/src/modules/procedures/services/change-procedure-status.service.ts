import { Injectable } from '@nestjs/common';
import { ApiException } from '../../../common/errors/api-exception.js';
import type { Procedure } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../infrastructure/database/prisma/prisma.service.js';
import { AUDIT_ACTIONS, AUDIT_MODULES } from '../../audit/audit.catalog.js';
import { AuditService } from '../../audit/services/audit.service.js';
import { ProceduresRepository } from '../repositories/procedures.repository.js';

export const PROCEDURE_STATUS_MESSAGES = {
  notFound: 'Procedimiento no encontrado',
  inactivated: 'Procedimiento inactivado correctamente',
  activated: 'Procedimiento activado correctamente',
  inactiveType: 'No se puede activar el procedimiento porque su tipo está inactivo',
} as const;

const statusLabel = (isActive: boolean) => (isActive ? 'Activo' : 'Inactivo');

const procedureStatusInclude = {
  procedureType: { select: { id: true, name: true } },
  servicio: { select: { id: true, nombre: true, duracionMaximaMin: true } },
  supplies: { include: { product: { select: { id: true, code: true, name: true } } } },
} as const;

export type ChangedProcedureStatus = { message: string; procedure: Procedure };

@Injectable()
export class ChangeProcedureStatusService {
  constructor(
    private readonly proceduresRepository: ProceduresRepository,
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async execute(id: string, isActive: boolean, actorId: string): Promise<ChangedProcedureStatus> {
    const message = isActive ? PROCEDURE_STATUS_MESSAGES.activated : PROCEDURE_STATUS_MESSAGES.inactivated;

    const procedure = await this.prisma.$transaction(async (tx) => {
      const existing = await tx.procedure.findUnique({
        where: { id },
        include: {
          procedureType: { select: { id: true, name: true, isActive: true } },
          servicio: { select: { id: true, nombre: true, duracionMaximaMin: true } },
          supplies: { include: { product: { select: { id: true, code: true, name: true } } } },
        },
      });
      if (!existing) throw ApiException.notFound(PROCEDURE_STATUS_MESSAGES.notFound);

      if (existing.isActive === isActive) return existing;
      if (isActive && !existing.procedureType.isActive) {
        throw ApiException.conflict(PROCEDURE_STATUS_MESSAGES.inactiveType);
      }

      const claimed = await tx.procedure.updateMany({
        where: { id, isActive: existing.isActive },
        data: { isActive },
      });
      if (claimed.count === 0) {
        const current = await tx.procedure.findUnique({
          where: { id },
          include: procedureStatusInclude,
        });
        if (!current) throw ApiException.notFound(PROCEDURE_STATUS_MESSAGES.notFound);
        return current;
      }

      const updated = await tx.procedure.findUniqueOrThrow({
        where: { id },
        include: procedureStatusInclude,
      });
      await this.audit.record(tx, {
        actorId,
        action: isActive ? AUDIT_ACTIONS.activate : AUDIT_ACTIONS.inactivate,
        module: AUDIT_MODULES.procedures,
        affectedRecord: `${updated.name} (${updated.procedureType.name})`,
        previousValue: { status: statusLabel(existing.isActive) },
        newValue: { status: statusLabel(isActive) },
      });
      return updated;
    });

    return { message, procedure };
  }
}
