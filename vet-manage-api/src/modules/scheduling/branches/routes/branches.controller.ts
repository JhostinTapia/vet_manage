import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { success } from '../../../../common/errors/api-response.js';
import { RequirePermissions } from '../../../identity/decorators/require-permissions.decorator.js';
import { ConsultBranchesService } from '../services/consult-branches.service.js';
import { RegisterBranchDto } from '../dtos/register-branch.dto.js';
import { ListBranchesService } from '../services/list-branches.service.js';
import { RegisterBranchService } from '../services/register-branch.service.js';

@Controller('scheduling')
export class BranchesController {
  constructor(
    private readonly listBranchesService: ListBranchesService,
    private readonly consultBranchesService: ConsultBranchesService,
    private readonly registerBranchService: RegisterBranchService,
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

  @Post('branches')
  @HttpCode(HttpStatus.CREATED)
  @RequirePermissions('branches:manage')
  async registerBranch(@Body() input: RegisterBranchDto) {
    return success(
      await this.registerBranchService.register(input),
      'Sucursal registrada correctamente',
      HttpStatus.CREATED,
    );
  }
}
