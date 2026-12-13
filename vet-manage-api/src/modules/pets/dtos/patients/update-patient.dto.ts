import { IsOptional } from 'class-validator';

// Campos editables del paciente (HU-08). Los tipos y mensajes los valida UpdatePatientService.
// clientId, code y status no se declaran: el ValidationPipe global (forbidNonWhitelisted) los rechaza con 400.
export class UpdatePatientDto {
  @IsOptional() name?: unknown;
  @IsOptional() speciesId?: unknown;
  @IsOptional() breedId?: unknown;
  @IsOptional() gender?: unknown;
  @IsOptional() birthDate?: unknown;
  @IsOptional() weightKg?: unknown;
  @IsOptional() heightCm?: unknown;
  @IsOptional() reproductiveStatus?: unknown;
  @IsOptional() color?: unknown;
}
