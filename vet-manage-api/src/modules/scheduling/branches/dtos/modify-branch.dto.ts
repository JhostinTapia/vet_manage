import { IsOptional } from 'class-validator';

// Los datos se validan en ModifyBranchService para mantener mensajes consistentes.
export class ModifyBranchDto {
  @IsOptional() nombre?: unknown;
  @IsOptional() direccion?: unknown;
}
