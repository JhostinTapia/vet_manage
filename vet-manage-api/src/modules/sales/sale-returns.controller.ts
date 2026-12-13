import { Body, Controller, Get, Headers, Param, Post, Req } from '@nestjs/common';
import { ApiException } from '../../common/errors/api-exception.js';
import { success } from '../../common/errors/api-response.js';
import { RequirePermissions } from '../identity/decorators/require-permissions.decorator.js';
import type { AuthenticatedRequest } from '../identity/types/authenticated-request.js';
import { RegisterSaleReturnDto } from './dtos/register-sale-return.dto.js';
import { SaleReturnsService } from './services/sale-returns.service.js';

@Controller('inventory')
@RequirePermissions('inventory:register-sale-return')
export class SaleReturnsController {
  constructor(private readonly returns: SaleReturnsService) {}

  @Get('sales/:saleId/returnable-items')
  async items(@Param('saleId') saleId: string) {
    return success(await this.returns.getReturnableItems(saleId));
  }

  @Post('sale-returns')
  async register(
    @Body() input: RegisterSaleReturnDto,
    @Req() request: AuthenticatedRequest,
    @Headers('idempotency-key') requestId?: string,
  ) {
    if (!request.user) throw ApiException.unauthorized();
    return success(await this.returns.register(input, request.user.id, requestId), 'Devolución registrada correctamente', 201);
  }
}
