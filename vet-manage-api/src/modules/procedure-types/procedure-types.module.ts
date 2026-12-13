import { Module } from '@nestjs/common';
import { PrismaModule } from '../../infrastructure/database/prisma/prisma.module.js';
import { AuditModule } from '../audit/audit.module.js';
import { IdentityModule } from '../identity/identity.module.js';
import { ProcedureTypesController } from './routes/procedure-types.controller.js';
import { ProcedureTypesRepository } from './repositories/procedure-types.repository.js';
import { ChangeProcedureTypeStatusService } from './services/change-procedure-type-status.service.js';
import { RegisterProcedureTypeService } from './services/register-procedure-type.service.js';

@Module({
  imports: [PrismaModule, AuditModule, IdentityModule],
  controllers: [ProcedureTypesController],
  providers: [ProcedureTypesRepository, RegisterProcedureTypeService, ChangeProcedureTypeStatusService],
})
export class ProcedureTypesModule {}
