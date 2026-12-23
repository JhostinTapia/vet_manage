import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../../../generated/prisma/client.js';
import { PrismaService } from '../../../../infrastructure/database/prisma/prisma.service.js';

type Db = Prisma.TransactionClient;

const contextSelect = {
  id: true,
  estado: true,
  fechaHora: true,
  pacienteId: true,
  paciente: {
    select: {
      id: true,
      name: true,
      status: true,
      clientId: true,
      client: {
        select: {
          id: true,
          status: true,
          person: { select: { firstName: true, lastName: true } },
        },
      },
      clinicalHistory: { select: { id: true, historyNumber: true } },
    },
  },
  clinicalAttention: {
    select: { id: true, createdAt: true, reasonForVisit: true, diagnosis: true, observations: true },
  },
} satisfies Prisma.CitaSelect;

export type AppointmentClinicalContext = Prisma.CitaGetPayload<{ select: typeof contextSelect }>;

@Injectable()
export class ClinicalAttentionRepository {
  constructor(private readonly prisma: PrismaService) {}

  transaction<T>(operation: (db: Db) => Promise<T>): Promise<T> {
    return this.prisma.$transaction(operation);
  }

  async lockAppointment(id: string, db: Db): Promise<void> {
    await db.$queryRaw`SELECT id FROM "citas" WHERE id = ${id}::uuid FOR UPDATE`;
  }

  findContext(id: string, db: Db | PrismaService = this.prisma) {
    return db.cita.findUnique({ where: { id }, select: contextSelect });
  }

  async setStatus(
    id: string,
    from: 'CONFIRMADA' | 'EN_CURSO',
    to: 'EN_CURSO' | 'FINALIZADA',
    actorId: string,
    now: Date,
    db: Db,
  ) {
    const { count } = await db.cita.updateMany({ where: { id, estado: from }, data: { estado: to } });
    if (count !== 1) return false;
    await db.cambioEstadoCita.create({
      data: {
        citaId: id,
        estadoAnterior: from,
        estadoNuevo: to,
        realizadoPorId: actorId,
        fechaHora: now,
      },
    });
    return true;
  }

  createAttention(
    data: {
      appointmentId: string;
      patientId: string;
      clientId: string;
      clinicalHistoryId: string;
      reasonForVisit: string;
      diagnosis: string;
      observations?: string | null;
      createdByUserId: string;
      createdAt: Date;
    },
    db: Db,
  ) {
    return db.clinicalAttention.create({
      data,
      select: {
        id: true,
        appointmentId: true,
        patientId: true,
        clientId: true,
        clinicalHistoryId: true,
        reasonForVisit: true,
        diagnosis: true,
        observations: true,
        createdByUserId: true,
        createdAt: true,
      },
    });
  }
}
