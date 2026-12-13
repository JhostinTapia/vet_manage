import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Req } from '@nestjs/common';
import { ApiException } from '../../../common/errors/api-exception.js';
import { success } from '../../../common/errors/api-response.js';
import { RequirePermissions } from '../../identity/decorators/require-permissions.decorator.js';
import type { AuthenticatedRequest } from '../../identity/types/authenticated-request.js';
import { ChangeProcedureTypeStatusDto } from '../dtos/change-procedure-type-status.dto.js';
import { RegisterProcedureTypeDto } from '../dtos/register-procedure-type.dto.js';
import { ProcedureTypesRepository } from '../repositories/procedure-types.repository.js';
import { ChangeProcedureTypeStatusService } from '../services/change-procedure-type-status.service.js';
import { RegisterProcedureTypeService } from '../services/register-procedure-type.service.js';

@Controller('procedure-types')
export class ProcedureTypesController {
  constructor(
    private readonly procedureTypesRepository: ProcedureTypesRepository,
    private readonly registerProcedureTypeService: RegisterProcedureTypeService,
    private readonly changeProcedureTypeStatusService: ChangeProcedureTypeStatusService,
  ) {}

  @Get()
  @RequirePermissions('procedure-types:read')
  async listProcedureTypes() {
    return success(await this.procedureTypesRepository.findAll(), 'Tipos de procedimiento consultados correctamente');
  }

  @Get('active')
  @RequirePermissions('procedure-types:read')
  async listActiveProcedureTypes() {
    return success(await this.procedureTypesRepository.findActive(), 'Tipos de procedimiento activos');
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @RequirePermissions('procedure-types:create')
  async registerProcedureType(@Body() dto: RegisterProcedureTypeDto, @Req() request: AuthenticatedRequest) {
    if (!request.user) throw ApiException.unauthorized();
    const created = await this.registerProcedureTypeService.execute(dto, request.user.id);
    return success(created, 'Tipo de procedimiento registrado exitosamente', HttpStatus.CREATED);
  }

  @Patch(':id/status')
  @RequirePermissions('procedure-types:inactivate')
  async changeStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ChangeProcedureTypeStatusDto,
    @Req() request: AuthenticatedRequest,
  ) {
    if (!request.user) throw ApiException.unauthorized();
    const result = await this.changeProcedureTypeStatusService.execute(id, dto.isActive, request.user.id);
    return success(result.procedureType, result.message);
  }

  @Patch(':id/inactivate')
  @RequirePermissions('procedure-types:inactivate')
  async inactivate(@Param('id', ParseUUIDPipe) id: string, @Req() request: AuthenticatedRequest) {
    if (!request.user) throw ApiException.unauthorized();
    const result = await this.changeProcedureTypeStatusService.execute(id, false, request.user.id);
    return success(result.procedureType, result.message);
  }

  @Patch(':id/activate')
  @RequirePermissions('procedure-types:inactivate')
  async activate(@Param('id', ParseUUIDPipe) id: string, @Req() request: AuthenticatedRequest) {
    if (!request.user) throw ApiException.unauthorized();
    const result = await this.changeProcedureTypeStatusService.execute(id, true, request.user.id);
    return success(result.procedureType, result.message);
  }
}
