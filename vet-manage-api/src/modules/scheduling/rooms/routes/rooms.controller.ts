import { Body, Controller, Get, HttpCode, HttpStatus, Post, Query } from '@nestjs/common';
import { success } from '../../../../common/errors/api-response.js';
import { RequirePermissions } from '../../../identity/decorators/require-permissions.decorator.js';
import { RegisterRoomDto } from '../dtos/register-room.dto.js';
import { ListRoomsService } from '../services/list-rooms.service.js';
import { RegisterRoomService } from '../services/register-room.service.js';

@Controller('scheduling/rooms')
export class RoomsController {
  constructor(
    private readonly registerRoomService: RegisterRoomService,
    private readonly listRoomsService: ListRoomsService,
  ) {}

  // Sucursales para el selector del listado de consultorios.
  @Get('branches')
  @RequirePermissions('rooms:read')
  async listBranches() {
    return success(await this.listRoomsService.listBranches(), 'Sucursales para consultar consultorios');
  }

  // Consultorios de una sucursal, con su nombre y estado.
  @Get()
  @RequirePermissions('rooms:read')
  async list(@Query('sucursalId') sucursalId?: string) {
    return success(await this.listRoomsService.list(sucursalId), 'Consultorios de la sucursal');
  }

  // Registrar un consultorio en una sucursal activa. Queda Activo y disponible al agendar.
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @RequirePermissions('rooms:manage')
  async register(@Body() input: RegisterRoomDto) {
    return success(
      await this.registerRoomService.register(input),
      'Consultorio registrado correctamente',
      HttpStatus.CREATED,
    );
  }
}
