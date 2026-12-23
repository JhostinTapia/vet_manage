import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Req } from '@nestjs/common';
import { ApiException } from '../../common/errors/api-exception.js';
import { success } from '../../common/errors/api-response.js';
import { RequirePermissions } from '../identity/decorators/require-permissions.decorator.js';
import type { AuthenticatedRequest } from '../identity/types/authenticated-request.js';
import { RegisterClinicalUseDto } from './dtos/register-clinical-use.dto.js';
import { ClinicalUsesService } from './services/clinical-uses.service.js';

// HU-07: salidas de inventario por productos utilizados durante una consulta.
@Controller('inventory/clinical-uses')
export class ClinicalUsesController {
  constructor(private readonly clinicalUses: ClinicalUsesService) {}

  @Get('consultations')
  @RequirePermissions('inventory:register-clinical-use')
  async listConsultations() {
    return success(await this.clinicalUses.listConsultations());
  }

  @Get('acts')
  @RequirePermissions('supplies-used:create')
  async listClinicalActs() {
    return success(await this.clinicalUses.listClinicalActs());
  }

  @Get('available-supplies')
  @RequirePermissions('supplies-used:create')
  async listAvailableSupplies() {
    return success(await this.clinicalUses.listAvailableSupplies());
  }

  @Get('acts/:appointmentId/used')
  @RequirePermissions('supplies-used:create')
  async listUsedSupplies(@Param('appointmentId', ParseUUIDPipe) appointmentId: string) {
    return success(await this.clinicalUses.listUsedSupplies(appointmentId));
  }

  @Post()
  @RequirePermissions('inventory:register-clinical-use')
  async register(@Body() input: RegisterClinicalUseDto, @Req() request: AuthenticatedRequest) {
    if (!request.user) throw ApiException.unauthorized();
    return success(await this.clinicalUses.register(input, request.user.id), 'Salida por uso clínico registrada correctamente', 201);
  }

  @Post('multiple')
  @RequirePermissions('supplies-used:create')
  async registerMany(@Body() input: RegisterClinicalUseDto, @Req() request: AuthenticatedRequest) {
    if (!request.user) throw ApiException.unauthorized();
    return success(await this.clinicalUses.registerMany(input, request.user.id), 'Insumos registrados correctamente', 201);
  }
}
