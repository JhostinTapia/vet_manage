import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../../../generated/prisma/client.js';
import { PrismaService } from '../../../../infrastructure/database/prisma/prisma.service.js';
import type { ValidRoomInput } from '../services/room-input.js';

type Db = Prisma.TransactionClient;

export const ROOM_SELECT = {
  id: true,
  sucursalId: true,
  nombre: true,
  tipo: true,
  estado: true,
} satisfies Prisma.SalaSelect;

export type RoomRecord = Prisma.SalaGetPayload<{ select: typeof ROOM_SELECT }>;

@Injectable()
export class RoomRepository {
  constructor(private readonly prisma: PrismaService) {}

  transaction<T>(operation: (db: Db) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(operation);
  }

  // Sucursal a la que se asignará el consultorio; se distingue si no existe o está dada de baja.
  findBranch(id: string, db: Db | PrismaService = this.prisma) {
    return db.sucursal.findUnique({
      where: { id },
      select: { id: true, nombre: true, estado: true },
    });
  }

  // Evita que dos registros simultáneos creen el mismo nombre en la sucursal con distinta capitalización.
  async lockName(sucursalId: string, nombre: string, db: Db): Promise<void> {
    const key = `room:name:${sucursalId}:${nombre.toLocaleLowerCase('es')}`;
    await db.$queryRaw`SELECT 1 WHERE pg_advisory_xact_lock(hashtextextended(${key}, 0)) IS NULL`;
  }

  // Consultorio por id, para cargar la edición y validar que exista.
  findById(id: string, db: Db | PrismaService = this.prisma): Promise<RoomRecord | null> {
    return db.sala.findUnique({
      where: { id },
      select: ROOM_SELECT,
    });
  }

  // Busca un consultorio con el mismo nombre en la misma sucursal sin distinguir mayúsculas.
  // Al editar se excluye el propio consultorio para permitir guardar el mismo nombre.
  findByNameInBranch(sucursalId: string, nombre: string, db: Db, excludeId?: string) {
    return db.sala.findFirst({
      where: {
        sucursalId,
        nombre: { equals: nombre, mode: 'insensitive' },
        ...(excludeId ? { id: { not: excludeId } } : {}),
      },
      select: { id: true },
    });
  }

  // El consultorio se crea Activo y siempre como Consultorio (los quirófanos se registran aparte).
  create(data: ValidRoomInput, db: Db): Promise<RoomRecord> {
    return db.sala.create({
      data: { ...data, tipo: 'CONSULTORIO', estado: true },
      select: ROOM_SELECT,
    });
  }

  // Cambia el estado solo si aún no está en ese valor; devuelve cuántos registros cambió.
  async setStatus(id: string, estado: boolean): Promise<number> {
    const result = await this.prisma.sala.updateMany({
      where: { id, estado: !estado },
      data: { estado },
    });
    return result.count;
  }

  // Renombra el consultorio conservando su id, por lo que las citas mantienen el vínculo.
  updateName(id: string, nombre: string, db: Db): Promise<RoomRecord> {
    return db.sala.update({
      where: { id, estado: true },
      data: { nombre },
      select: ROOM_SELECT,
    });
  }

  // Sucursales que se pueden elegir para consultar sus consultorios; incluye las inactivas.
  listBranches() {
    return this.prisma.sucursal.findMany({
      orderBy: { nombre: 'asc' },
      select: { id: true, nombre: true, estado: true },
    });
  }

  // Consultorios de una sucursal, activos e inactivos, en orden alfabético.
  listByBranch(sucursalId: string): Promise<RoomRecord[]> {
    return this.prisma.sala.findMany({
      where: { sucursalId, tipo: 'CONSULTORIO' },
      orderBy: { nombre: 'asc' },
      select: ROOM_SELECT,
    });
  }
}
