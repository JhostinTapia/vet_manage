import { IsOptional } from 'class-validator';

// Los datos se validan en validateClinicServiceInput para responder con los mensajes del formulario.
// @IsOptional solo marca las propiedades como permitidas por el ValidationPipe (whitelist).
export class RegisterClinicServiceDto {
  @IsOptional() nombre?: unknown;
  @IsOptional() descripcion?: unknown;
  // Minutos, en períodos de 30 (30 a 240). Si no se envía, 30.
  @IsOptional() duracionMaximaMin?: unknown;
}
