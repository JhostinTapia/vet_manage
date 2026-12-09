import { IsOptional } from 'class-validator';

// Los datos se validan en RegisterBranchService para mantener mensajes consistentes.
export class RegisterBranchDto {
  @IsOptional() nombre?: unknown;
  @IsOptional() direccion?: unknown;
}
