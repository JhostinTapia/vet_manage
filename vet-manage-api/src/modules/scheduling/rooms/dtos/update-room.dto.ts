import { IsOptional } from 'class-validator';

// El nombre se valida en validateRoomName para responder con el mensaje del formulario.
// @IsOptional solo marca la propiedad como permitida por el ValidationPipe (whitelist).
export class UpdateRoomDto {
  @IsOptional() nombre?: unknown;
}
