import { IsOptional } from 'class-validator';

// Los datos se validan en validateRoomInput para responder con los mensajes del formulario.
// @IsOptional solo marca las propiedades como permitidas por el ValidationPipe (whitelist).
export class RegisterRoomDto {
  @IsOptional() sucursalId?: unknown;
  @IsOptional() nombre?: unknown;
}
