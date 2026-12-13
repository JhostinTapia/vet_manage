import { Body, Controller, Get, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { success } from '../../common/errors/api-response.js';
import { RequirePermissions } from '../identity/decorators/require-permissions.decorator.js';
import { CreatePromotionDto } from './dtos/create-promotion.dto.js';
import { PromotionsService } from './services/promotions.service.js';

@Controller('inventory')
export class PromotionsController {
  constructor(private readonly promotions: PromotionsService) {}

  @Post('promotions')
  @RequirePermissions('inventory:configure-promotions')
  async create(@Body() input: CreatePromotionDto) {
    return success(await this.promotions.create(input), 'Promoción registrada correctamente', 201);
  }

  @Get('batches/:id/promotions')
  @RequirePermissions('inventory:read')
  async listForBatch(@Param('id', ParseUUIDPipe) id: string) {
    return success(await this.promotions.listForBatch(id));
  }
}
