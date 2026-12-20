import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '../../../generated/prisma/client.js';
import { ApiException } from '../../../common/errors/api-exception.js';
import { PrismaService } from '../../../infrastructure/database/prisma/prisma.service.js';
import { AUDIT_ACTIONS, AUDIT_MODULES } from '../../audit/audit.catalog.js';
import { AuditService } from '../../audit/services/audit.service.js';
import type { RegisterClinicalUseDto } from '../dtos/register-clinical-use.dto.js';
import { CLINICAL_USE_MESSAGES, validateClinicalSuppliesInput, validateClinicalUseInput } from './clinical-use-input.service.js';
import { isExpirationDateExpired } from './expiration-alerts.service.js';

const personName = { select: { firstName: true, lastName: true } } as const;

const movementInclude = {
  batch: {
    select: {
      id: true,
      code: true,
      product: {
        select: { id: true, code: true, name: true, description: true },
      },
    },
  },
  user: { select: { id: true, person: personName } },
  appointment: {
    select: {
      id: true,
      numero: true,
      fechaHora: true,
      paciente: { select: { name: true } },
    },
  },
} as const;

type ClinicalUseMovement = Prisma.InventoryMovementGetPayload<{
  include: typeof movementInclude;
}>;
type UsedSupplyResponse = {
  id: string;
  productId: string;
  productName: string;
  description: string;
  quantity: number;
  occurredAt: string;
  userName: string;
  batchCode: string;
};

const consultationWhere: Prisma.CitaWhereInput = {
  tipo: 'CONSULTA',
  estado: { notIn: ['CANCELADA', 'NO_ASISTIO'] },
};

const clinicalActWhere: Prisma.CitaWhereInput = {
  estado: 'EN_CURSO',
  paciente: { status: 'ACTIVE', client: { status: 'ACTIVE' } },
  OR: [
    { tipo: 'CONSULTA' },
    { servicio: { is: { procedimientos: { some: { isActive: true } } } } },
  ],
};

@Injectable()
export class ClinicalUsesService {
  private readonly logger = new Logger(ClinicalUsesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async listClinicalActs() {
    const appointments = await this.prisma.cita.findMany({
      where: clinicalActWhere,
      select: {
        id: true,
        numero: true,
        tipo: true,
        fechaHora: true,
        paciente: { select: { name: true } },
        veterinario: { select: { person: personName } },
        servicio: {
          select: {
            nombre: true,
            procedimientos: { where: { isActive: true }, select: { id: true }, take: 1 },
          },
        },
      },
      orderBy: [{ fechaHora: 'desc' }, { numero: 'desc' }],
    });

    return appointments.map(({ id, numero, tipo, fechaHora, paciente, veterinario, servicio }) => {
      const hasProcedure = (servicio?.procedimientos?.length ?? 0) > 0;
      return {
        id,
        number: numero,
        date: fechaHora.toISOString(),
        patientName: paciente.name,
        veterinarianName: `${veterinario.person.firstName} ${veterinario.person.lastName}`,
        kind: hasProcedure ? ('PROCEDURE' as const) : ('CONSULTATION' as const),
        procedureName: hasProcedure ? (servicio?.nombre ?? null) : null,
        appointmentType: tipo,
      };
    });
  }

  async listAvailableSupplies() {
    const products = await this.prisma.product.findMany({
      where: {
        isActive: true,
        stock: { gt: 0 },
        batches: { some: { availableQuantity: { gt: 0 } } },
      },
      select: {
        id: true,
        code: true,
        name: true,
        description: true,
        stock: true,
        batches: {
          where: { availableQuantity: { gt: 0 } },
          select: { availableQuantity: true, expirationDate: true },
        },
      },
      orderBy: { name: 'asc' },
    });

    return products.flatMap((product) => {
      const availableBatches = product.batches.filter(({ expirationDate }) => !isExpirationDateExpired(expirationDate));
      const batchStock = availableBatches.reduce((total, batch) => total + batch.availableQuantity, 0);
      const stock = Math.min(product.stock, batchStock);
      return stock > 0
        ? [
            {
              id: product.id,
              code: product.code,
              name: product.name,
              description: product.description,
              stock,
            },
          ]
        : [];
    });
  }

  async listUsedSupplies(appointmentId: string): Promise<UsedSupplyResponse[]> {
    const movements = await this.prisma.inventoryMovement.findMany({
      where: { appointmentId, type: 'USO_CLINICO' },
      include: movementInclude,
      orderBy: [{ occurredAt: 'asc' }, { id: 'asc' }],
    });
    return movements.map((movement) => this.toUsedSupplyResponse(movement));
  }

  async listConsultations() {
    const consultations = await this.prisma.cita.findMany({
      where: consultationWhere,
      select: {
        id: true,
        numero: true,
        fechaHora: true,
        paciente: { select: { name: true } },
        veterinario: { select: { person: personName } },
      },
      orderBy: [{ fechaHora: 'desc' }, { numero: 'desc' }],
    });
    return consultations.map(({ id, numero, fechaHora, paciente, veterinario }) => ({
      id,
      number: numero,
      date: fechaHora.toISOString(),
      patientName: paciente.name,
      veterinarianName: `${veterinario.person.firstName} ${veterinario.person.lastName}`,
    }));
  }

  async register(input: RegisterClinicalUseDto, userId: string) {
    const validation = validateClinicalUseInput(input);
    if (!validation.valid) {
      const errors = Object.values(validation.errors);
      throw ApiException.badRequest(errors.length === 1 ? errors[0] : 'Revisa los datos de la salida', errors);
    }
    const { appointmentId, productId, quantity } = validation.value;

    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const consultation = await tx.cita.findFirst({
            where: { id: appointmentId, ...consultationWhere },
            select: { id: true, numero: true },
          });
          if (!consultation) throw ApiException.notFound('La consulta seleccionada no existe o no está disponible');

          const product = await tx.product.findFirst({
            where: { id: productId, isActive: true },
            select: { id: true },
          });
          if (!product) throw ApiException.notFound('El producto seleccionado no existe');

          const batch = await this.takeFromBatch(tx, productId, quantity);

          const [updatedProduct] = await tx.product.updateManyAndReturn({
            where: { id: productId, stock: { gte: quantity }, isActive: true },
            data: { stock: { decrement: quantity } },
            select: { id: true, stock: true },
          });
          if (!updatedProduct) throw ApiException.conflict('Las existencias del producto no permiten registrar la salida');

          const movement = await tx.inventoryMovement.create({
            data: {
              batchId: batch.id,
              type: 'USO_CLINICO',
              quantity,
              stockBefore: batch.availableQuantity + quantity,
              stockAfter: batch.availableQuantity,
              reason: `Uso clínico en la consulta N.º ${consultation.numero}`,
              userId,
              appointmentId,
            },
            include: movementInclude,
          });
          return {
            product: updatedProduct,
            movement: this.toResponse(movement),
          };
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted },
      );
    } catch (error) {
      if (error instanceof ApiException) throw error;
      this.logger.error('No se pudo registrar la salida por uso clínico', error);
      throw ApiException.internalServerError('No se pudo registrar la salida por uso clínico');
    }
  }

  async registerMany(input: RegisterClinicalUseDto, userId: string) {
    const validation = validateClinicalSuppliesInput(input);
    if (!validation.valid) {
      const errors = [...new Set(Object.values(validation.errors))];
      throw ApiException.badRequest(errors.length === 1 ? errors[0] : 'Revisa los insumos ingresados', errors);
    }

    const { appointmentId, items } = validation.value;
    try {
      return await this.prisma.$transaction(
        async (tx) => {
          const appointment = await tx.cita.findFirst({
            where: { id: appointmentId, ...clinicalActWhere },
            select: {
              id: true,
              numero: true,
              paciente: { select: { name: true } },
              servicio: {
                select: {
                  nombre: true,
                  procedimientos: { where: { isActive: true }, select: { id: true }, take: 1 },
                },
              },
            },
          });
          if (!appointment) {
            throw ApiException.conflict('Solo se pueden registrar insumos en una atención o procedimiento en curso con paciente y cliente activos');
          }

          const saved: UsedSupplyResponse[] = [];
          const stockUpdates: Array<{ id: string; stock: number }> = [];
          for (const item of items) {
            const product = await tx.product.findFirst({
              where: { id: item.productId, isActive: true },
              select: { id: true },
            });
            if (!product) throw ApiException.conflict(CLINICAL_USE_MESSAGES.supplyUnavailable);

            if ((await this.findUsableBatches(tx, product.id)).length === 0) {
              throw ApiException.conflict(CLINICAL_USE_MESSAGES.supplyUnavailable);
            }
            const batch = await this.takeFromBatch(tx, product.id, item.quantity);

            const [updatedProduct] = await tx.product.updateManyAndReturn({
              where: {
                id: product.id,
                stock: { gte: item.quantity },
                isActive: true,
              },
              data: { stock: { decrement: item.quantity } },
              select: { id: true, stock: true },
            });
            if (!updatedProduct) {
              throw ApiException.conflict('Las existencias del producto no permiten registrar la cantidad solicitada');
            }

            const movement = await tx.inventoryMovement.create({
              data: {
                batchId: batch.id,
                type: 'USO_CLINICO',
                quantity: item.quantity,
                stockBefore: batch.availableQuantity + item.quantity,
                stockAfter: batch.availableQuantity,
                reason:
                  (appointment.servicio?.procedimientos?.length ?? 0) > 0
                    ? `Uso clínico en el servicio ${appointment.servicio!.nombre} (cita N.º ${appointment.numero})`
                    : `Uso clínico en la consulta N.º ${appointment.numero}`,
                userId,
                appointmentId,
              },
              include: movementInclude,
            });
            saved.push(this.toUsedSupplyResponse(movement));
            const usableStock = (await this.findUsableBatches(tx, product.id)).reduce((total, remainingBatch) => total + remainingBatch.availableQuantity, 0);
            stockUpdates.push({
              id: updatedProduct.id,
              stock: Math.min(updatedProduct.stock, usableStock),
            });
          }

          await this.audit.record(tx, {
            actorId: userId,
            action: AUDIT_ACTIONS.register,
            module: AUDIT_MODULES.clinicalSupplies,
            affectedRecord: `${appointment.paciente.name} · Cita N.º ${appointment.numero}`,
            newValue: {
              appointmentId,
              items: saved.map(({ productId, productName, quantity }) => ({
                productId,
                productName,
                quantity,
              })),
            },
          });

          return { items: saved, products: stockUpdates };
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted },
      );
    } catch (error) {
      if (error instanceof ApiException) throw error;
      this.logger.error('No se pudieron registrar los insumos utilizados', error);
      throw ApiException.internalServerError('No se pudieron registrar los insumos utilizados');
    }
  }

  // Descuenta de un único lote vigente: el que caduca primero y cubre toda la cantidad (misma regla que HU-08).
  private async takeFromBatch(tx: Prisma.TransactionClient, productId: string, quantity: number) {
    const usable = await this.findUsableBatches(tx, productId);
    for (const candidate of usable.filter(({ availableQuantity }) => availableQuantity >= quantity)) {
      const [batch] = await tx.batch.updateManyAndReturn({
        where: { id: candidate.id, availableQuantity: { gte: quantity } },
        data: { availableQuantity: { decrement: quantity } },
        select: { id: true, availableQuantity: true },
      });
      if (batch) return batch;
    }

    const balances = (await this.findUsableBatches(tx, productId)).map(({ availableQuantity }) => availableQuantity);
    const stock = balances.reduce((total, balance) => total + balance, 0);
    const largest = Math.max(0, ...balances);
    throw ApiException.conflict(`Unidades de producto insuficiente. Cantidad actual en stock: ${stock}${largest < stock ? ` (máximo por lote: ${largest})` : ''}`);
  }

  private async findUsableBatches(tx: Prisma.TransactionClient, productId: string) {
    const batches = await tx.batch.findMany({
      where: { productId, availableQuantity: { gt: 0 } },
      select: { id: true, availableQuantity: true, expirationDate: true },
      orderBy: [{ expirationDate: 'asc' }, { createdAt: 'asc' }, { code: 'asc' }],
    });
    return batches.filter(({ expirationDate }) => !isExpirationDateExpired(expirationDate));
  }

  private toUsedSupplyResponse(movement: ClinicalUseMovement): UsedSupplyResponse {
    return {
      id: movement.id,
      productId: movement.batch.product.id,
      productName: movement.batch.product.name,
      description: movement.batch.product.description ?? '',
      quantity: movement.quantity,
      occurredAt: movement.occurredAt.toISOString(),
      userName: `${movement.user.person.firstName} ${movement.user.person.lastName}`.trim(),
      batchCode: movement.batch.code,
    };
  }

  private toResponse(movement: ClinicalUseMovement) {
    return {
      id: movement.id,
      type: movement.type,
      quantity: movement.quantity,
      reason: movement.reason ?? '',
      previousBalance: movement.stockBefore,
      resultingBalance: movement.stockAfter,
      occurredAt: movement.occurredAt.toISOString(),
      batch: movement.batch,
      description: movement.batch.product.description ?? '',
      user: { id: movement.user.id, ...movement.user.person },
      consultation: movement.appointment && {
        id: movement.appointment.id,
        number: movement.appointment.numero,
        date: movement.appointment.fechaHora.toISOString(),
        patientName: movement.appointment.paciente.name,
      },
    };
  }
}
