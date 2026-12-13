import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query, Req } from '@nestjs/common';
import { ApiException } from '../../../common/errors/api-exception.js';
import { success } from '../../../common/errors/api-response.js';
import { RequirePermissions } from '../../identity/decorators/require-permissions.decorator.js';
import type { AuthenticatedRequest } from '../../identity/types/authenticated-request.js';
import { CreatePurchaseOrderDto } from '../dtos/create-purchase-order.dto.js';
import { ListPurchaseOrdersQueryDto } from '../dtos/list-purchase-orders-query.dto.js';
import { RegisterPurchaseOrderReceiptDto } from '../dtos/register-purchase-order-receipt.dto.js';
import { PurchaseOrdersService } from '../services/purchase-orders.service.js';

// HU-27: órdenes de compra elaboradas por el Gerente.
@Controller('purchase-orders')
export class PurchaseOrdersController {
  constructor(private readonly purchaseOrders: PurchaseOrdersService) {}

  @Get()
  @RequirePermissions('purchase-orders:read')
  async list(@Query() query: ListPurchaseOrdersQueryDto) {
    return success(await this.purchaseOrders.list(query));
  }

  @Get(':id')
  @RequirePermissions('purchase-orders:read')
  async findById(@Param('id', ParseUUIDPipe) id: string) {
    return success(await this.purchaseOrders.findById(id));
  }

  @Post()
  @RequirePermissions('purchase-orders:create')
  async create(@Body() input: CreatePurchaseOrderDto) {
    return success(await this.purchaseOrders.create(input), 'Orden de compra registrada correctamente', 201);
  }

  // HU-28: el Bodeguero registra las cantidades recibidas de una orden.
  @Post(':id/receipts')
  @RequirePermissions('purchase-orders:receive')
  async registerReceipt(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() input: RegisterPurchaseOrderReceiptDto,
    @Req() request: AuthenticatedRequest,
  ) {
    if (!request.user) throw ApiException.unauthorized();
    return success(
      await this.purchaseOrders.registerReceipt(id, input, request.user.id),
      'Recepción registrada correctamente',
      201,
    );
  }

  // HU-28: consulta de las recepciones registradas para una orden.
  @Get(':id/receipts')
  @RequirePermissions('purchase-orders:read')
  async listReceipts(@Param('id', ParseUUIDPipe) id: string) {
    return success(await this.purchaseOrders.listReceipts(id));
  }
}
