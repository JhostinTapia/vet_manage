import { Module } from '@nestjs/common';
import { PrismaModule } from '../../../infrastructure/database/prisma/prisma.module.js';
import { IdentityModule } from '../../identity/identity.module.js';
import { ProcedureAgendaModule } from '../../procedures/procedure-agenda.module.js';
import { BranchRepository } from './repositories/branch.repository.js';
import { BranchesController } from './routes/branches.controller.js';
import { ChangeBranchStatusService } from './services/change-branch-status.service.js';
import { ConsultBranchesService } from './services/consult-branches.service.js';
import { ListBranchesService } from './services/list-branches.service.js';
import { ModifyBranchService } from './services/modify-branch.service.js';
import { RegisterBranchService } from './services/register-branch.service.js';

// Sucursales, salas y servicios: catálogos de consulta que usan todas las secciones de la agenda.
@Module({
  imports: [PrismaModule, IdentityModule, ProcedureAgendaModule],
  controllers: [BranchesController],
  providers: [
    BranchRepository,
    ChangeBranchStatusService,
    ConsultBranchesService,
    ListBranchesService,
    ModifyBranchService,
    RegisterBranchService,
  ],
  exports: [BranchRepository],
})
export class BranchesModule {}
