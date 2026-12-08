import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../infrastructure/database/prisma/prisma.service.js';
import type { ValidBranchInput } from '../services/branch-input.js';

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
    return this.prisma.sucursal.update({
      where: { id },
      data,
      select: { id: true, nombre: true, direccion: true, estado: true },
    });
  }

  findActiveServices() {
    return this.prisma.servicio.findMany({
      where: { estado: true },
      orderBy: { nombre: 'asc' },
      select: { id: true, nombre: true, duracionMaximaMin: true },
    });
  }

  create(data: ValidBranchInput) {
    return this.prisma.sucursal.create({
      data: { ...data, estado: true },
      select: { id: true, nombre: true, direccion: true, estado: true },
    });
  }
}
