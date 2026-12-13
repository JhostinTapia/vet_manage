import { IsOptional } from 'class-validator';

// Tipos validados en el servicio para responder con mensajes HU-29.
export class RegisterClinicalHistoryDto {
  @IsOptional() antecedents?: unknown;
  @IsOptional() currentStatus?: unknown;
}
