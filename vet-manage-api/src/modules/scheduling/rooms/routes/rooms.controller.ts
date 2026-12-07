import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { success } from '../../../../common/errors/api-response.js';
import { RequirePermissions } from '../../../identity/decorators/require-permissions.decorator.js';
import { RegisterRoomDto } from '../dtos/register-room.dto.js';
import { RegisterRoomService } from '../services/register-room.service.js';

@Controller('scheduling/rooms')
export class RoomsController {
  constructor(private readonly registerRoomService: RegisterRoomService) {}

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
