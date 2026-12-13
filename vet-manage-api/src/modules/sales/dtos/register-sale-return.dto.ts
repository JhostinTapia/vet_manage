import { Allow } from 'class-validator';

export class RegisterSaleReturnDto {
  @Allow() saleId?: unknown;
  @Allow() saleDetailId?: unknown;
  @Allow() quantity?: unknown;
  @Allow() reason?: unknown;
  @Allow() condition?: unknown;
}
