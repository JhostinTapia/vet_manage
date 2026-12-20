import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class RegisterClinicalAttentionDto {
  @IsString({ message: 'La razón de cita es obligatoria' })
  @MinLength(1, { message: 'La razón de cita es obligatoria' })
  reasonForVisit!: string;

  @IsString({ message: 'El diagnóstico es obligatorio' })
  @MinLength(1, { message: 'El diagnóstico es obligatorio' })
  diagnosis!: string;

  @IsOptional()
  @IsString({ message: 'Las observaciones deben ser texto' })
  @MaxLength(200, { message: 'Máximo 100 palabras' })
  observations?: string;
}
