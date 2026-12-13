import { IsOptional } from 'class-validator';

// Los tipos y mensajes los valida RegisterVaccinationService (HU-21).
// El responsable y la fecha de registro no se declaran: el ValidationPipe global rechaza con 400 si llegan.
export class RegisterVaccinationDto {
  @IsOptional() applicationDate?: unknown;
  @IsOptional() vaccineId?: unknown;
  @IsOptional() lot?: unknown;
  @IsOptional() dose?: unknown;
  @IsOptional() nextDoseDate?: unknown;
  @IsOptional() observations?: unknown;
}
