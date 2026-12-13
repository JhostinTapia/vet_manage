import { IsOptional } from 'class-validator';

// Los tipos y formatos los valida el servicio, para responder con los mensajes de la HU.
export class UpdateClientDto {
  @IsOptional()
  firstName?: unknown;

  @IsOptional()
  lastName?: unknown;

  @IsOptional()
  email?: unknown;

  @IsOptional()
  phoneCountryCode?: unknown;

  @IsOptional()
  phone?: unknown;

  @IsOptional()
  address?: unknown;

  // El tipo y el número de identificación no se pueden cambiar: se aceptan para no rechazar el formulario
  // y el servicio los ignora.
  @IsOptional()
  identificationType?: unknown;

  @IsOptional()
  identification?: unknown;
}
