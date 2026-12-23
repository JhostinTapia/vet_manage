import { IsOptional } from 'class-validator';

// Los tipos y mensajes los valida validatePrescription (HU-34).
// El veterinario responsable y la fecha de emisión no se declaran: los pone el servidor.
export class SavePrescriptionDto {
  @IsOptional() generalIndications?: unknown;
  @IsOptional() observations?: unknown;
  @IsOptional() items?: unknown;
}
