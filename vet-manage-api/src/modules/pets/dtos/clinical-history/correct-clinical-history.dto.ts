import { IsOptional } from 'class-validator';

export class CorrectClinicalHistoryDto {
  @IsOptional() reason?: unknown;
  @IsOptional() antecedents?: unknown;
}
