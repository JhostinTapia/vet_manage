import { IsBoolean } from 'class-validator';

export class ChangeProcedureTypeStatusDto {
  @IsBoolean({ message: 'isActive debe ser un booleano' })
  isActive!: boolean;
}
