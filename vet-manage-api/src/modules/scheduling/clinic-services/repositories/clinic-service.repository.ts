import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../../../generated/prisma/client.js';
import { PrismaService } from '../../../../infrastructure/database/prisma/prisma.service.js';
import type { ValidClinicService } from '../services/clinic-service-input.js';

type Db = Prisma.TransactionClient;

export const CLINIC_SERVICE_SELECT = {
  id: true,
  nombre: true,
  descripcion: true,
  duracionMaximaMin: true,
  estado: true,
  creadoEn: true,
} satisfies Prisma.ServicioSelect;

export type ClinicServiceRecord = Prisma.ServicioGetPayload<{ select: typeof CLINIC_SERVICE_SELECT }>;

@Injectable()
export class ClinicServiceRepository {
  constructor(private readonly prisma: PrismaService) {}

  transaction<T>(operation: (db: Db) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(operation);
  }

  // Evita que dos registros simultáneos creen el mismo nombre con distinta capitalización.
  async lockName(nombre: string, db: Db): Promise<void> {
    const key = `clinic-service:name:${nombre.toLocaleLowerCase('es')}`;
    await db.$queryRaw`SELECT 1 WHERE pg_advisory_xact_lock(hashtextextended(${key}, 0)) IS NULL`;
  }

  // Busca un servicio con el mismo nombre sin distinguir mayúsculas; al modificar se excluye el propio servicio.
  findByName(nombre: string, db: Db, excludeId?: string) {
    return db.servicio.findFirst({
      where: {
        nombre: { equals: nombre, mode: 'insensitive' },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });
  }

  findById(id: string, db: Db | PrismaService = this.prisma): Promise<ClinicServiceRecord | null> {
    return db.servicio.findUnique({ where: { id }, select: CLINIC_SERVICE_SELECT });
  }

  // Cambia el estado solo si el servicio está en el estado contrario; devuelve cuántos registros cambió.
  // Las citas y las tarifas del servicio no se tocan.
  async setStatus(id: string, estado: boolean): Promise<number> {
    const { count } = await this.prisma.servicio.updateMany({
      where: { id, estado: !estado },
      data: { estado },
    });
    return count;
  }

  // Solo cambia nombre, descripción y duración; las citas y tarifas del servicio no se tocan.
  update(id: string, data: ValidClinicService, db: Db): Promise<ClinicServiceRecord> {
    return db.servicio.update({ where: { id }, data, select: CLINIC_SERVICE_SELECT });
  }

  // Catálogo en orden alfabético. Cada servicio trae las sucursales activas donde tiene tarifa activa.
  list(filter: { nombre?: string; estado?: boolean }) {
    return this.prisma.servicio.findMany({
      where: {
        ...(filter.nombre ? { nombre: { contains: filter.nombre, mode: 'insensitive' } } : {}),
        ...(filter.estado === undefined ? {} : { estado: filter.estado }),
      },
      orderBy: { nombre: 'asc' },
      select: {
        ...CLINIC_SERVICE_SELECT,
        tarifas: {
          where: { estado: true, sucursal: { estado: true } },
          orderBy: { sucursal: { nombre: 'asc' } },
          select: { importe: true, sucursal: { select: { id: true, nombre: true } } },
        },
      },
    });
  }

  create(data: ValidClinicService, db: Db): Promise<ClinicServiceRecord> {
    return db.servicio.create({ data: { ...data, estado: true }, select: CLINIC_SERVICE_SELECT });
  }
}
