import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiException } from '../../../common/errors/api-exception.js';
import { success } from '../../../common/errors/api-response.js';
import { RequirePermissions } from '../../identity/decorators/require-permissions.decorator.js';
import type { AuthenticatedRequest } from '../../identity/types/authenticated-request.js';
import { ChangeProcedureStatusDto } from '../dtos/change-procedure-status.dto.js';
import { RegisterProcedureDto } from '../dtos/register-procedure.dto.js';
import { ProceduresRepository } from '../repositories/procedures.repository.js';
import { ChangeProcedureStatusService } from '../services/change-procedure-status.service.js';
import { RegisterProcedureService } from '../services/register-procedure.service.js';

@Controller('procedures')
export class ProceduresController {
  constructor(
    private readonly proceduresRepository: ProceduresRepository,
    private readonly registerProcedureService: RegisterProcedureService,
    private readonly changeProcedureStatusService: ChangeProcedureStatusService,
  ) {}

  @Get('agenda-services')
  @RequirePermissions('procedures:read')
  async listAgendaServices() {
    return success(
      await this.proceduresRepository.findActiveAgendaServices(),
      'Servicios de agenda consultados correctamente',
    );
  }

  @Get()
  @RequirePermissions('procedures:read')
  async listProcedures(@Query('servicioId', new ParseUUIDPipe({ optional: true })) servicioId?: string) {
    return success(await this.proceduresRepository.findAll(servicioId), 'Procedimientos consultados correctamente');
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @RequirePermissions('procedures:create')
  async registerProcedure(@Body() dto: RegisterProcedureDto, @Req() request: AuthenticatedRequest) {
    if (!request.user) throw ApiException.unauthorized();
    const created = await this.registerProcedureService.execute(dto, request.user.id);
    return success(created, 'Procedimiento registrado exitosamente', HttpStatus.CREATED);
  }

  @Patch(':id/status')
  @RequirePermissions('procedures:deactivate')
  async changeStatus(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ChangeProcedureStatusDto, @Req() request: AuthenticatedRequest) {
    if (!request.user) throw ApiException.unauthorized();
    const result = await this.changeProcedureStatusService.execute(id, dto.isActive, request.user.id);
    return success(result.procedure, result.message);
  }

  @Patch(':id/deactivate')
  @RequirePermissions('procedures:deactivate')
  async deactivate(@Param('id', ParseUUIDPipe) id: string, @Req() request: AuthenticatedRequest) {
    if (!request.user) throw ApiException.unauthorized();
    const result = await this.changeProcedureStatusService.execute(id, false, request.user.id);
    return success(result.procedure, result.message);
  }

  @Patch(':id/activate')
  @RequirePermissions('procedures:deactivate')
  async activate(@Param('id', ParseUUIDPipe) id: string, @Req() request: AuthenticatedRequest) {
    if (!request.user) throw ApiException.unauthorized();
    const result = await this.changeProcedureStatusService.execute(id, true, request.user.id);
    return success(result.procedure, result.message);
  }
}
