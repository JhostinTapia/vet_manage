import { Controller, Get, Param, ParseUUIDPipe, Patch } from '@nestjs/common';
import { success } from '../../../../common/errors/api-response.js';
import { RequirePermissions } from '../../../identity/decorators/require-permissions.decorator.js';
import { ChangeBranchStatusService } from '../services/change-branch-status.service.js';
import { ConsultBranchesService } from '../services/consult-branches.service.js';
import { ListBranchesService } from '../services/list-branches.service.js';

@Controller('scheduling')
export class BranchesController {
  constructor(
    private readonly listBranchesService: ListBranchesService,
    private readonly consultBranchesService: ConsultBranchesService,
    private readonly statusService: ChangeBranchStatusService,
  ) {}

  // Sucursales activas con sus salas activas (consultorios y quirófanos).
  @Get('branches')
  @RequirePermissions('branches:read')
  async listBranches() {
    return success(await this.listBranchesService.listBranches(), 'Sucursales activas');
  }

  @Get('branches/management')
  @RequirePermissions('branches:manage')
  async listManagedBranches() {
    return success(await this.consultBranchesService.list(), 'Sucursales consultadas');
  }

  @Get('branches/management/:id')
  @RequirePermissions('branches:manage')
  async branchDetail(@Param('id', ParseUUIDPipe) id: string) {
    return success(await this.consultBranchesService.detail(id), 'Sucursal consultada');
  }

  @Patch('branches/management/:id/deactivate')
  @RequirePermissions('branches:manage')
  async deactivateBranch(@Param('id', ParseUUIDPipe) id: string) {
    return success(await this.statusService.deactivate(id), 'Sucursal dada de baja correctamente');
  }

  @Get('services')
  @RequirePermissions('branches:read')
  async listServices() {
    return success(await this.listBranchesService.listServices(), 'Servicios activos');
  }
}
