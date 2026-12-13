import { IsOptional, IsString } from 'class-validator';

export class DeactivatePatientDto {
  @IsOptional()
  @IsString({ message: 'Ingrese el motivo de la baja' })
  reason?: string;
}
