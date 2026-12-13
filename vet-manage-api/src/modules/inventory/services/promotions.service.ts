import { Injectable } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { ApiException } from '../../../common/errors/api-exception.js';
import { PrismaService } from '../../../infrastructure/database/prisma/prisma.service.js';
import { getExpirationAlertCutoff, isExpirationDateExpired } from './expiration-alerts.service.js';
import { validatePromotionInput, type PromotionInput } from './promotion-input.service.js';

const PROMOTION_ERRORS = {
  expiredBatch: 'No se pueden configurar promociones para lotes caducados',
  outsideWindow: 'Solo se permiten promociones para lotes que caducan dentro de los próximos 30 días',
  noStock: 'No se pueden configurar promociones para lotes sin existencias disponibles',
  endAfterExpiry: 'La promoción no puede finalizar después de la fecha de caducidad del lote',
  overlap: 'El lote ya tiene una promoción registrada para ese período',
} as const;

@Injectable()
export class PromotionsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(input: PromotionInput) {
    const validation = validatePromotionInput(input);
    if (!validation.valid) {
      throw ApiException.badRequest(validation.message, validation.errors);
    }

    const value = validation.value;

    return this.prisma.$transaction(async (tx) => {
      // Serialize all promotion registrations for a lot. The parameter is
      // bound by Prisma; no request data is interpolated into SQL text.
      const lockedBatches = await tx.$queryRaw<Array<{ id: string }>>(
        Prisma.sql`SELECT "id" FROM "batches" WHERE "id" = ${value.batchId}::uuid FOR UPDATE`,
      );
      if (lockedBatches.length === 0) throw ApiException.notFound('Lote no encontrado');

      const batch = await tx.batch.findUnique({
        where: { id: value.batchId },
        select: {
          id: true,
          code: true,
          expirationDate: true,
          availableQuantity: true,
          product: { select: { id: true, name: true, unitPrice: true } },
        },
      });
      if (!batch) throw ApiException.notFound('Lote no encontrado');

      // Evaluate calendar-day rules against one UTC-normalized reference date,
      // using the same helpers as HU-12 (including a lot expiring today).
      const referenceDate = new Date();
      if (isExpirationDateExpired(batch.expirationDate, referenceDate)) {
        throw ApiException.badRequest(PROMOTION_ERRORS.expiredBatch);
      }

      const expirationDay = batch.expirationDate.toISOString().slice(0, 10);
      const cutoffDay = getExpirationAlertCutoff(referenceDate).toISOString().slice(0, 10);
      if (expirationDay > cutoffDay) {
        throw ApiException.badRequest(PROMOTION_ERRORS.outsideWindow);
      }

      if (batch.availableQuantity <= 0) {
        throw ApiException.badRequest(PROMOTION_ERRORS.noStock);
      }

      if (value.endDateText > expirationDay) {
        throw ApiException.badRequest(PROMOTION_ERRORS.endAfterExpiry);
      }

      // The requested period is inclusive at both ends, so sharing a boundary
      // day is an overlap. The lot row lock prevents concurrent requests from
      // passing this check at the same time under PostgreSQL READ COMMITTED.
      const overlappingPromotion = await tx.promotion.findFirst({
        where: {
          batchId: value.batchId,
          startDate: { lte: value.endDate },
          endDate: { gte: value.startDate },
        },
        select: { id: true },
      });
      if (overlappingPromotion) throw ApiException.conflict(PROMOTION_ERRORS.overlap);

      // This is a reference calculated at setup time. HU-21 remains responsible
      // for deciding whether/how a promotion affects a sale.
      const promotionalPrice = batch.product.unitPrice
        .mul(new Prisma.Decimal(100).minus(value.percentage))
        .div(100)
        .toDecimalPlaces(2);

      const promotion = await tx.promotion.create({
        data: {
          batchId: batch.id,
          percentage: value.percentage,
          startDate: value.startDate,
          endDate: value.endDate,
          promotionalPrice,
        },
        select: {
          id: true,
          batchId: true,
          percentage: true,
          startDate: true,
          endDate: true,
          promotionalPrice: true,
        },
      });

      return this.serializePromotion(promotion);
    }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });
  }

  async listForBatch(batchId: string) {
    const batch = await this.prisma.batch.findUnique({ where: { id: batchId }, select: { id: true } });
    if (!batch) throw ApiException.notFound('Lote no encontrado');

    const promotions = await this.prisma.promotion.findMany({
      where: { batchId },
      orderBy: [{ startDate: 'asc' }, { id: 'asc' }],
      select: {
        id: true,
        batchId: true,
        percentage: true,
        startDate: true,
        endDate: true,
        promotionalPrice: true,
      },
    });
    return promotions.map((promotion) => this.serializePromotion(promotion));
  }

  private serializePromotion(promotion: {
    id: string;
    batchId: string | null;
    percentage: Prisma.Decimal;
    startDate: Date;
    endDate: Date;
    promotionalPrice: Prisma.Decimal;
  }) {
    return {
      id: promotion.id,
      batchId: promotion.batchId,
      percentage: promotion.percentage.toString(),
      startDate: promotion.startDate.toISOString().slice(0, 10),
      endDate: promotion.endDate.toISOString().slice(0, 10),
      promotionalPrice: promotion.promotionalPrice.toFixed(2),
    };
  }
}
