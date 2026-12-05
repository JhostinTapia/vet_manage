import { Body, Controller, Get, HttpCode, HttpStatus, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { ApiException } from '../../../../common/errors/api-exception.js';
import { success } from '../../../../common/errors/api-response.js';
import { RequirePermissions } from '../../../identity/decorators/require-permissions.decorator.js';
import type { AuthenticatedRequest } from '../../../identity/types/authenticated-request.js';
import { RegisterClinicServiceDto } from '../dtos/register-clinic-service.dto.js';
import { ListClinicServicesService } from '../services/list-clinic-services.service.js';
import { ModifyClinicServiceService } from '../services/modify-clinic-service.service.js';
import { RegisterClinicServiceService } from '../services/register-clinic-service.service.js';

@Controller('scheduling/clinic-services')
export class ClinicServicesController {
  constructor(
    private readonly registerService: RegisterClinicServiceService,
    private readonly listService: ListClinicServicesService,
    private readonly modifyService: ModifyClinicServiceService,
  ) {}

  // Catálogo de servicios. Filtros opcionales: nombre (parte del nombre) y estado (TODOS, ACTIVOS o INACTIVOS).
  // Sin services:manage solo se devuelven los servicios activos.
  @Get()
  @RequirePermissions('services:read')
  async list(
    @Req() request: AuthenticatedRequest,
    @Query('nombre') nombre?: string,
    @Query('estado') estado?: string,
  ) {
    if (!request.user) throw ApiException.unauthorized();
    return success(await this.listService.list(request.user.id, { nombre, estado }), 'Catálogo de servicios');
  }

  // registrar un servicio de atención. Queda Activo y sin tarifa en las sucursales.
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @RequirePermissions('services:manage')
  async register(@Body() input: RegisterClinicServiceDto) {
    return success(await this.registerService.register(input), 'Servicio registrado correctamente', HttpStatus.CREATED);
  }

  // Datos actuales de un servicio para modificarlo.
  @Get(':id')
  @RequirePermissions('services:manage')
  async detail(@Param('id') id: string) {
    return success(await this.modifyService.get(id), 'Servicio consultado correctamente');
  }

  // Modificar el nombre, la descripción o la duración máxima de un servicio.
  @Patch(':id')
  @RequirePermissions('services:manage')
  async modify(@Param('id') id: string, @Body() input: RegisterClinicServiceDto) {
    return success(await this.modifyService.modify(id, input), 'Servicio modificado correctamente');
  }
}
