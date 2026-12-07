import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma/prisma.service.js';

import { ApiException } from '../../../../common/errors/api-exception.js';
import type { Prisma } from '../../../../generated/prisma/client.js';

async function lockRate(tx: Prisma.TransactionClient, id: string) {
  await tx.$queryRaw`SELECT id FROM tarifas WHERE id = ${id}::uuid FOR UPDATE`;
  const rate = await tx.tarifa.findUnique({ where: { id }, select: rateSelect });
  if (!rate) throw ApiException.notFound('Tarifa no encontrada');
  return rate;
}

const rateSelect = {
  id: true,
  servicioId: true,
  sucursalId: true,
  importe: true,
  fechaVigencia: true,
  estado: true,
  servicio: { select: { id: true, nombre: true, estado: true } },
  sucursal: { select: { id: true, nombre: true, estado: true } },
} as const;

@Injectable()
export class RateRepository {
  constructor(private readonly prisma: PrismaService) {}

  findService(id: string) {
    return this.prisma.servicio.findUnique({ where: { id }, select: { id: true, nombre: true, estado: true } });
  }

  findServices() {
    return this.prisma.servicio.findMany({
      orderBy: { nombre: 'asc' },
      select: { id: true, nombre: true, duracionMaximaMin: true, estado: true },
    });
  }

  findBranch(id: string) {
    return this.prisma.sucursal.findUnique({ where: { id }, select: { id: true, nombre: true, estado: true } });
  }

  findMany(servicioId?: string, sucursalId?: string, activeOnly = false) {
    return this.prisma.tarifa.findMany({
      where: {
        ...(activeOnly ? { estado: true, servicio: { estado: true }, sucursal: { estado: true } } : {}),
        ...(servicioId ? { servicioId } : {}),
        ...(sucursalId ? { sucursalId } : {}),
      },
      orderBy: [{ sucursalId: 'asc' }, { servicioId: 'asc' }, { fechaVigencia: 'desc' }],
      select: rateSelect,
    });
  }

  findActive(servicioId: string, sucursalId: string) {
    return this.prisma.tarifa.findFirst({
      where: { servicioId, sucursalId, estado: true },
      select: rateSelect,
    });
  }

  changeAmount(id: string, importe: number, realizadoPorId?: string) {
    return this.prisma.$transaction(async (tx) => {
      const rate = await lockRate(tx, id);
      if (!rate.estado) throw ApiException.badRequest('Reactive la tarifa antes de cambiar su importe');
      if (rate.importe.equals(importe)) throw ApiException.badRequest('El nuevo importe es igual al vigente');
      const fechaHora = new Date(Math.max(Date.now(), rate.fechaVigencia.getTime() + 1));
      return tx.tarifa.update({
        where: { id }, select: rateSelect,
        data: { importe, fechaVigencia: fechaHora, historial: { create: {
          tipo: 'CAMBIO_IMPORTE', importeAnterior: rate.importe, importeNuevo: importe, fechaHora, realizadoPorId,
        } } },
      });
    });
  }

  // Una sola tarifa por servicio y sucursal: la primera vez se crea y después se actualiza.
  // Cada movimiento queda en el historial con quien lo hizo.
  upsert(servicioId: string, sucursalId: string, importe: number, realizadoPorId?: string) {
    return this.prisma.$transaction(async (transaction) => {
      const current = await transaction.tarifa.findUnique({
        where: { servicioId_sucursalId: { servicioId, sucursalId } },
        select: { id: true, importe: true, estado: true },
      });

      if (!current) {
        return transaction.tarifa.create({
          data: {
            servicioId,
            sucursalId,
            importe,
            historial: { create: { tipo: 'REGISTRO', importeNuevo: importe, realizadoPorId } },
          },
          select: rateSelect,
        });
      }

      const priceChanged = Number(current.importe) !== importe;
      const movements = [
        ...(current.estado ? [] : [{ tipo: 'REACTIVACION' as const, realizadoPorId }]),
        ...(priceChanged
          ? [{ tipo: 'CAMBIO_IMPORTE' as const, importeAnterior: current.importe, importeNuevo: importe, realizadoPorId }]
          : []),
      ];

      return transaction.tarifa.update({
        where: { id: current.id },
        data: {
          importe,
          estado: true,
          ...(priceChanged ? { fechaVigencia: new Date() } : {}),
          historial: { create: movements },
        },
        select: rateSelect,
      });
    });
  }

  deactivateService(id: string) {
    return this.prisma.servicio.update({
      where: { id },
      data: { estado: false },
      select: { id: true, nombre: true, estado: true },
    });
  }

  activateService(id: string) {
    return this.prisma.servicio.update({
      where: { id },
      data: { estado: true },
      select: { id: true, nombre: true, estado: true },
    });
  }
}
