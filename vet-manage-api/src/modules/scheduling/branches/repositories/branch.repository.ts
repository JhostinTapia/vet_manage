import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../../../generated/prisma/client.js';
import { ApiException } from '../../../../common/errors/api-exception.js';
import { PrismaService } from '../../../../infrastructure/database/prisma/prisma.service.js';
import { BRANCH_MESSAGES, type ValidBranchInput } from '../services/branch-input.js';

// Sucursales, salas y servicios activos para los selectores de la agenda.
@Injectable()
export class BranchRepository {
  constructor(private readonly prisma: PrismaService) {}

  findActiveBranchesWithRooms() {
    return this.prisma.sucursal.findMany({
      where: { estado: true },
      orderBy: { nombre: 'asc' },
      select: {
        id: true,
        nombre: true,
        salas: {
          where: { estado: true },
          orderBy: { nombre: 'asc' },
          select: { id: true, nombre: true, tipo: true },
        },
      },
    });
  }

  findManagedBranches() {
    return this.prisma.sucursal.findMany({
      orderBy: { nombre: 'asc' },
      select: { id: true, nombre: true, direccion: true, estado: true },
    });
  }

  findManagedBranchById(id: string) {
    return this.prisma.sucursal.findUnique({
      where: { id },
      select: { id: true, nombre: true, direccion: true, estado: true },
    });
  }

  deactivate(id: string) {
    return this.prisma.sucursal.updateMany({
      where: { id, estado: true },
      data: { estado: false },
    });
  }

  updateManagedBranch(id: string, data: { nombre: string; direccion: string }) {
    return this.prisma.$transaction(async (db) => {
      await this.ensureUniqueName(data.nombre, db, id);
      return db.sucursal.update({
        where: { id },
        data,
        select: { id: true, nombre: true, direccion: true, estado: true },
      });
    });
  }

  findActiveServices() {
    return this.prisma.servicio.findMany({
      // Un servicio está disponible si está activo y, cuando representa un
      // procedimiento del catálogo, ese procedimiento también está activo.
      where: {
        estado: true,
        OR: [{ procedureId: null }, { procedure: { isActive: true } }],
      },
      orderBy: { nombre: 'asc' },
      select: { id: true, nombre: true, descripcion: true, duracionMaximaMin: true },
    });
  }

  create(data: ValidBranchInput) {
    return this.prisma.$transaction(async (db) => {
      await this.ensureUniqueName(data.nombre, db);
      return db.sucursal.create({
        data: { ...data, estado: true },
        select: { id: true, nombre: true, direccion: true, estado: true },
      });
    });
  }

  private async ensureUniqueName(nombre: string, db: Prisma.TransactionClient, excludeId?: string) {
    const key = `branch:name:${nombre.toLocaleLowerCase('es')}`;
    await db.$queryRaw`SELECT 1 WHERE pg_advisory_xact_lock(hashtextextended(${key}, 0)) IS NULL`;
    const duplicate = await db.sucursal.findFirst({
      where: { nombre: { equals: nombre, mode: 'insensitive' }, id: excludeId ? { not: excludeId } : undefined },
      select: { id: true },
    });
    if (duplicate) {
      throw new ApiException(BRANCH_MESSAGES.duplicated, 409, [BRANCH_MESSAGES.duplicated], 'BRANCH_DUPLICATED');
    }
  }
}
