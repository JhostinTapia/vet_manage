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

  async history(id: string) {
    const rate = await this.prisma.tarifa.findUnique({ where: { id }, select: {
      estado: true, historial: {
        orderBy: [{ fechaHora: 'desc' }, { id: 'desc' }],
        select: { id: true, tipo: true, importeAnterior: true, importeNuevo: true, fechaHora: true,
          realizadoPor: { select: { person: { select: { firstName: true, lastName: true } } } },
        },
      },
    } });
    if (!rate) throw ApiException.notFound('Tarifa no encontrada');
    return rate.historial.map(({ realizadoPor, ...event }, index, events) => ({
      ...event, hasta: events[index - 1]?.fechaHora ?? null,
      vigente: index === 0 && rate.estado,
      responsable: realizadoPor ? `${realizadoPor.person.firstName} ${realizadoPor.person.lastName}` : null,
    }));
  }

  setStatus(id: string, estado: boolean, realizadoPorId: string) {
    return this.prisma.$transaction(async tx => {
      const rate = await lockRate(tx, id);
      if (rate.estado === estado) return rate;
      const fechaHora = new Date(Math.max(Date.now(), rate.fechaVigencia.getTime() + 1));
      return tx.tarifa.update({ where: { id }, select: rateSelect, data: {
        estado, fechaVigencia: fechaHora, historial: { create: {
          tipo: estado ? 'REACTIVACION' : 'INACTIVACION', fechaHora, realizadoPorId,
          importeAnterior: rate.importe, importeNuevo: rate.importe,
        } },
      } });
    });
  }

  async create(servicioId: string, sucursalId: string, importe: number, realizadoPorId?: string) {
    try {
      return await this.prisma.tarifa.create({
        data: { servicioId, sucursalId, importe,
          historial: { create: { tipo: 'REGISTRO', importeNuevo: importe, realizadoPorId } },
        },
        select: rateSelect,
      });
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'P2002') {
        throw ApiException.conflict('Este servicio ya tiene una tarifa en esta sucursal; cambie su importe o reactívela');
      }
      throw error;
    }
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
