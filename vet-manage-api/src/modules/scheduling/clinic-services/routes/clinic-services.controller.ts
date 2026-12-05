import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { success } from '../../../../common/errors/api-response.js';
import { RequirePermissions } from '../../../identity/decorators/require-permissions.decorator.js';
import { RegisterClinicServiceDto } from '../dtos/register-clinic-service.dto.js';
import { RegisterClinicServiceService } from '../services/register-clinic-service.service.js';

@Controller('scheduling/clinic-services')
export class ClinicServicesController {
  constructor(private readonly registerService: RegisterClinicServiceService) {}

  // registrar un servicio de atención. Queda Activo y sin tarifa en las sucursales.
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @RequirePermissions('services:manage')
  async register(@Body() input: RegisterClinicServiceDto) {
    return success(await this.registerService.register(input), 'Servicio registrado correctamente', HttpStatus.CREATED);
  }
}
