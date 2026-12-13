import { IsOptional } from 'class-validator';

// Los tipos y mensajes los valida el servicio compartido de edición (HU-22).
// El responsable, la fecha de registro y el id no se declaran: el ValidationPipe global rechaza con 400 si llegan.
export class UpdateVaccinationDto {
  @IsOptional() applicationDate?: unknown;
  @IsOptional() vaccineId?: unknown;
  @IsOptional() lot?: unknown;
  @IsOptional() dose?: unknown;
  @IsOptional() nextDoseDate?: unknown;
  @IsOptional() observations?: unknown;
}
