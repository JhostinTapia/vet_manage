import { Body, Controller, Get, HttpCode, HttpStatus, Param, ParseBoolPipe, Patch, Post, Query } from '@nestjs/common';
import { success } from '../../../../common/errors/api-response.js';
import { RequirePermissions } from '../../../identity/decorators/require-permissions.decorator.js';
import { RegisterRoomDto } from '../dtos/register-room.dto.js';
import { UpdateRoomDto } from '../dtos/update-room.dto.js';
import { DeactivateRoomService } from '../services/deactivate-room.service.js';
import { ListRoomsService } from '../services/list-rooms.service.js';
import { RegisterRoomService } from '../services/register-room.service.js';
import { UpdateRoomService } from '../services/update-room.service.js';

@Controller('scheduling/rooms')
export class RoomsController {
  constructor(
    private readonly registerRoomService: RegisterRoomService,
    private readonly listRoomsService: ListRoomsService,
    private readonly updateRoomService: UpdateRoomService,
    private readonly deactivateRoomService: DeactivateRoomService,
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

  // Consultorio por id, para precargar la edición.
  @Get(':id')
  @RequirePermissions('rooms:read')
  async detail(@Param('id') id: string) {
    return success(await this.listRoomsService.getById(id), 'Consultorio de la sucursal');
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

  // Modificar el nombre de un consultorio conservando su vínculo con las citas.
  @Patch(':id')
  @RequirePermissions('rooms:manage')
  async update(@Param('id') id: string, @Body() input: UpdateRoomDto) {
    return success(
      await this.updateRoomService.update(id, input),
      'Consultorio actualizado correctamente',
    );
  }

  // Dar de baja un consultorio: deja de ofrecerse para nuevas citas y conserva las existentes.
  @Patch(':id/deactivate')
  @RequirePermissions('rooms:manage')
  async deactivate(
    @Param('id') id: string,
    @Body('estadoEsperado', new ParseBoolPipe({ optional: true })) expectedActive?: boolean,
  ) {
    return success(
      await this.deactivateRoomService.deactivate(id, expectedActive),
      'Consultorio dado de baja correctamente',
    );
  }
}
