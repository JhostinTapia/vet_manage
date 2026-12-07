import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import { success } from '../../../../common/errors/api-response.js';
import { RequirePermissions } from '../../../identity/decorators/require-permissions.decorator.js';
import { ConsultBranchesService } from '../services/consult-branches.service.js';
import { ListBranchesService } from '../services/list-branches.service.js';

@Controller('scheduling')
export class BranchesController {
  constructor(
    private readonly listBranchesService: ListBranchesService,
    private readonly consultBranchesService: ConsultBranchesService,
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

  @Get('services')
  @RequirePermissions('branches:read')
  async listServices() {
    return success(await this.listBranchesService.listServices(), 'Servicios activos');
  }
}
