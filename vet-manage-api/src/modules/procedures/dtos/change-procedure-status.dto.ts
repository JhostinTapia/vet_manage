import { IsBoolean } from 'class-validator';

export class ChangeProcedureStatusDto {
  @IsBoolean({ message: 'isActive debe ser un booleano' })
  isActive!: boolean;
}
