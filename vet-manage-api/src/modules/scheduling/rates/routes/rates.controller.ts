import { Body, Controller, Get, Param, ParseBoolPipe, ParseUUIDPipe, Patch, Post, Query, Req } from '@nestjs/common';
import { success } from '../../../../common/errors/api-response.js';
import { RequirePermissions } from '../../../identity/decorators/require-permissions.decorator.js';
import type { AuthenticatedRequest } from '../../../identity/types/authenticated-request.js';
import { CreateRateDto } from '../dtos/create-rate.dto.js';
import { UpdateRateDto } from '../dtos/update-rate.dto.js';
import { RatesService } from '../services/rates.service.js';

import { AccessService } from '../../../identity/services/access.service.js';

@Controller('scheduling/rates')
export class RatesController {
  constructor(private readonly rates: RatesService, private readonly access: AccessService) {}

  @Get()
  @RequirePermissions('rates:read')
  async list(@Req() request: AuthenticatedRequest, @Query('servicioId') servicioId?: string, @Query('sucursalId') sucursalId?: string) {
    const permissions = await this.access.getPermissionKeys(request.user!.id);
    return success(await this.rates.list(servicioId, sucursalId, !permissions.has('rates:manage')), 'Catálogo de tarifas');
  }

  @Get('services')
  @RequirePermissions('rates:read')
  async listServices() {
    return success(await this.rates.listServices(), 'Catálogo de servicios');
  }

  @Post()
  @RequirePermissions('rates:manage')
  async create(@Body() dto: CreateRateDto, @Req() request: AuthenticatedRequest) {
    return success(await this.rates.save(dto, request.user?.id), 'Tarifa registrada correctamente');
  }

  @Patch(':id')
  @RequirePermissions('rates:manage')
  async update(@Param('id') id: string, @Body() dto: UpdateRateDto, @Req() request: AuthenticatedRequest) {
    return success(await this.rates.update(id, dto, request.user?.id), 'Tarifa actualizada correctamente');
  }

  @Get(':id/history')
  @RequirePermissions('rates:manage')
  async history(@Param('id', ParseUUIDPipe) id: string) {
    return success(await this.rates.history(id), 'Historial de tarifa');
  }

  @Patch(':id/status')
  @RequirePermissions('rates:manage')
  async setStatus(@Param('id', ParseUUIDPipe) id: string, @Body('estado', new ParseBoolPipe()) estado: boolean, @Req() request: AuthenticatedRequest) {
    return success(await this.rates.setStatus(id, estado, request.user!.id), 'Estado de tarifa actualizado');
  }

  @Patch('services/:id/deactivate')
  @RequirePermissions('rates:manage')
  async deactivateService(@Param('id') id: string) {
    return success(await this.rates.deactivateService(id), 'Servicio inactivado correctamente');
  }

  @Patch('services/:id/activate')
  @RequirePermissions('rates:manage')
  async activateService(@Param('id') id: string) {
    return success(await this.rates.activateService(id), 'Servicio activado correctamente');
  }
}
