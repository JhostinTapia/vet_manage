import { Injectable } from '@nestjs/common';
import { isUUID } from 'class-validator';
import { ApiException } from '../../../common/errors/api-exception.js';
import { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../infrastructure/database/prisma/prisma.service.js';
import type { RegisterSaleReturnDto } from '../dtos/register-sale-return.dto.js';
import { parseSaleReturn, requireConfirmedSale } from './sale-return-input.js';

const accessoryLine = {
  isActive: true,
  product: { category: { name: { equals: 'Accesorios', mode: 'insensitive' } } },
} satisfies Prisma.SaleDetailWhereInput;

const completedReturn = { type: 'CLIENTE', status: 'DEVUELTO' } as const;

@Injectable()
export class SaleReturnsService {
  constructor(private readonly prisma: PrismaService) {}

  async getReturnableItems(saleId: string) {
    if (!isUUID(saleId)) throw ApiException.badRequest('Debe seleccionar una venta confirmada');
    const sale = await this.prisma.sale.findUnique({
      where: { id: saleId },
      select: {
        status: true,
        details: {
          where: accessoryLine, orderBy: { id: 'asc' },
          select: {
            id: true, quantity: true,
            product: { select: { id: true, name: true } }, batch: { select: { id: true, code: true } },
            returns: { where: completedReturn, select: { quantity: true } },
          },
        },
      },
    });
    requireConfirmedSale(sale?.status);
    const items = (sale?.details ?? []).map(line => {
      const returnedQuantity = line.returns.reduce((sum, entry) => sum + entry.quantity, 0);
      return {
        saleDetailId: line.id, productId: line.product.id, productName: line.product.name,
        batchId: line.batch.id, batchCode: line.batch.code, soldQuantity: line.quantity,
        returnedQuantity, remainingQuantity: Math.max(0, line.quantity - returnedQuantity),
      };
    });
    return { saleId, items };
  }

  async register(input: RegisterSaleReturnDto, userId: string, requestId?: string) {
    const { saleId, saleDetailId, quantity, reason, condition } = parseSaleReturn(input);
    if (requestId !== undefined && !isUUID(requestId, '4')) {
      throw ApiException.badRequest('Idempotency-Key debe ser un UUID v4');
    }
    return this.prisma.$transaction(async tx => {
      // El bloqueo por venta ordena sus devoluciones y mantiene estable el estado de pago.
      // En READ COMMITTED la suma posterior incluye lo guardado por la solicitud anterior.
      const [sale] = await tx.$queryRaw<{ status: string }[]>`
        SELECT status::text FROM sales WHERE id = ${saleId}::uuid FOR UPDATE
      `;
      requireConfirmedSale(sale?.status);
      const line = await tx.saleDetail.findFirst({
        where: { ...accessoryLine, id: saleDetailId, saleId }, select: { batchId: true, quantity: true },
      });
      if (!line) throw ApiException.badRequest('Debe seleccionar el producto y el lote de la venta');
      const previous = await tx.productReturn.aggregate({
        where: { saleDetailId, ...completedReturn }, _sum: { quantity: true },
      });
      const remaining = line.quantity - (previous._sum.quantity ?? 0);
      if (requestId) {
        const saved = await tx.productReturn.findUnique({ where: { id: requestId } });
        if (saved) {
          if (saved.userId !== userId || saved.saleDetailId !== saleDetailId.toLowerCase() ||
              saved.quantity !== quantity || saved.reason !== reason || saved.condition !== condition) {
            throw ApiException.conflict('El identificador de la solicitud ya se utilizó en otra devolución');
          }
          return { ...saved, saleId, remainingQuantity: Math.max(0, remaining) };
        }
      }
      if (remaining <= 0) throw ApiException.conflict('No existen unidades pendientes de devolución');
      if (quantity > remaining) throw ApiException.conflict('La cantidad supera las unidades pendientes de devolución');

      const [record] = await tx.productReturn.createManyAndReturn({
        data: { id: requestId, saleDetailId, batchId: line.batchId, quantity, reason, condition, userId, ...completedReturn },
        skipDuplicates: true,
      });
      if (!record) throw ApiException.conflict('El identificador de la solicitud ya se utilizó en otra devolución');
      return { ...record, saleId, remainingQuantity: remaining - quantity };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });
  }
}
