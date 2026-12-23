import { Injectable } from '@nestjs/common';
import { ApiException } from '../../../../common/errors/api-exception.js';
import { CLINICAL_ATTENTION_MESSAGES } from '../clinical-attention.messages.js';
import type { RegisterClinicalAttentionDto } from '../dtos/register-clinical-attention.dto.js';
import { ClinicalAttentionRepository, type AppointmentClinicalContext } from '../repositories/clinical-attention.repository.js';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const WORDS = /\S+/g;

const isUniqueViolation = (error: unknown) =>
  typeof error === 'object' && error !== null && 'code' in error && (error as { code: string }).code === 'P2002';

const asText = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

const countWords = (value: string) => (value.match(WORDS) ?? []).length;

const fullName = (person: { firstName: string; lastName: string } | null | undefined) =>
  [person?.firstName, person?.lastName].filter(Boolean).join(' ').trim();

const ecuadorDateTime = (date: Date) => {
  const parts = new Intl.DateTimeFormat('es-EC', {
    timeZone: 'America/Guayaquil',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('day')}-${get('month')}-${get('year')} ${get('hour')}:${get('minute')}`;
};

@Injectable()
export class ClinicalAttentionService {
  constructor(private readonly repository: ClinicalAttentionRepository) {}

  async getContext(appointmentId: string) {
    this.assertUuid(appointmentId);
    const appointment = await this.repository.findContext(appointmentId);
    if (!appointment) throw this.notFound();
    return this.toContext(appointment);
  }

  async start(appointmentId: string, actorId: string, now = new Date()) {
    this.assertUuid(appointmentId);
    return this.repository.transaction(async (db) => {
      await this.repository.lockAppointment(appointmentId, db);
      const appointment = await this.repository.findContext(appointmentId, db);
      if (!appointment) throw this.notFound();

      if (appointment.clinicalAttention || appointment.estado === 'FINALIZADA') {
        throw this.alreadyRegistered(appointment.clinicalAttention?.id);
      }

      this.assertCanStart(appointment);

      const changed = await this.repository.setStatus(appointmentId, 'CONFIRMADA', 'EN_CURSO', actorId, now, db);
      if (!changed) throw this.concurrency();

      const refreshed = await this.repository.findContext(appointmentId, db);
      if (!refreshed) throw this.notFound();
      return this.toContext(refreshed);
    });
  }

  async register(
    appointmentId: string,
    dto: RegisterClinicalAttentionDto,
    actorId: string,
    now = new Date(),
  ) {
    this.assertUuid(appointmentId);
    const data = this.validate(dto);

    return this.repository.transaction(async (db) => {
      await this.repository.lockAppointment(appointmentId, db);
      const appointment = await this.repository.findContext(appointmentId, db);
      if (!appointment) throw this.notFound();

      if (appointment.clinicalAttention || appointment.estado === 'FINALIZADA') {
        throw this.alreadyRegistered(appointment.clinicalAttention?.id);
      }
      if (appointment.estado !== 'EN_CURSO') {
        throw new ApiException(CLINICAL_ATTENTION_MESSAGES.notInCourse, 409, [], 'CLINICAL_ATTENTION_INVALID_STATE');
      }
      this.assertActiveActors(appointment);
      const history = appointment.paciente.clinicalHistory;
      if (!history) {
        throw new ApiException(
          CLINICAL_ATTENTION_MESSAGES.clinicalHistoryRequired,
          409,
          ['clinicalHistoryId'],
          'CLINICAL_ATTENTION_HISTORY_REQUIRED',
        );
      }

      let attention;
      try {
        attention = await this.repository.createAttention(
          {
            appointmentId,
            patientId: appointment.paciente.id,
            clientId: appointment.paciente.client.id,
            clinicalHistoryId: history.id,
            reasonForVisit: data.reasonForVisit,
            diagnosis: data.diagnosis,
            observations: data.observations,
            createdByUserId: actorId,
            createdAt: now,
          },
          db,
        );
      } catch (error) {
        if (isUniqueViolation(error)) throw this.alreadyRegistered();
        throw error;
      }

      const changed = await this.repository.setStatus(appointmentId, 'EN_CURSO', 'FINALIZADA', actorId, now, db);
      if (!changed) throw this.concurrency();

      return {
        id: attention.id,
        appointmentId: attention.appointmentId,
        patientId: attention.patientId,
        clientId: attention.clientId,
        clinicalHistoryId: attention.clinicalHistoryId,
        reasonForVisit: attention.reasonForVisit,
        diagnosis: attention.diagnosis,
        observations: attention.observations,
        createdByUserId: attention.createdByUserId,
        createdAt: attention.createdAt.toISOString(),
        createdAtLabel: ecuadorDateTime(attention.createdAt),
        appointmentStatus: 'FINALIZADA' as const,
        correction: { available: true, changeId: 'hu-32', attentionId: attention.id },
      };
    });
  }

  private validate(dto: RegisterClinicalAttentionDto) {
    const reasonForVisit = asText(dto.reasonForVisit);
    const diagnosis = asText(dto.diagnosis);
    const observationsRaw = typeof dto.observations === 'string' ? dto.observations.trim() : '';
    const observations = observationsRaw ? observationsRaw : null;

    if (!reasonForVisit) {
      throw new ApiException(CLINICAL_ATTENTION_MESSAGES.reasonRequired, 400, ['reasonForVisit'], 'CLINICAL_ATTENTION_REASON_REQUIRED');
    }
    if (reasonForVisit.length < 10 || reasonForVisit.length > 200) {
      throw new ApiException(CLINICAL_ATTENTION_MESSAGES.reasonLength, 400, ['reasonForVisit'], 'CLINICAL_ATTENTION_REASON_LENGTH');
    }
    if (!diagnosis) {
      throw new ApiException(CLINICAL_ATTENTION_MESSAGES.diagnosisRequired, 400, ['diagnosis'], 'CLINICAL_ATTENTION_DIAGNOSIS_REQUIRED');
    }
    if (diagnosis.length > 700) {
      throw new ApiException(CLINICAL_ATTENTION_MESSAGES.diagnosisLength, 400, ['diagnosis'], 'CLINICAL_ATTENTION_DIAGNOSIS_LENGTH');
    }
    if (observations && (countWords(observations) > 100 || observations.length > 200)) {
      throw new ApiException(CLINICAL_ATTENTION_MESSAGES.observationsWords, 400, ['observations'], 'CLINICAL_ATTENTION_OBSERVATIONS_LIMIT');
    }

    return { reasonForVisit, diagnosis, observations };
  }

  private assertCanStart(appointment: AppointmentClinicalContext) {
    if (appointment.estado !== 'CONFIRMADA') {
      throw new ApiException(CLINICAL_ATTENTION_MESSAGES.mustBeConfirmed, 409, [], 'CLINICAL_ATTENTION_NOT_CONFIRMABLE');
    }
    this.assertActiveActors(appointment);
    if (!appointment.paciente.clinicalHistory) {
      throw new ApiException(
        CLINICAL_ATTENTION_MESSAGES.clinicalHistoryRequired,
        409,
        ['clinicalHistoryId'],
        'CLINICAL_ATTENTION_HISTORY_REQUIRED',
      );
    }
  }

  private assertActiveActors(appointment: AppointmentClinicalContext) {
    if (appointment.paciente.status !== 'ACTIVE') {
      throw new ApiException(CLINICAL_ATTENTION_MESSAGES.patientInactive, 409, ['patientId'], 'CLINICAL_ATTENTION_PATIENT_INACTIVE');
    }
    if (appointment.paciente.client.status !== 'ACTIVE') {
      throw new ApiException(CLINICAL_ATTENTION_MESSAGES.clientInactive, 409, ['clientId'], 'CLINICAL_ATTENTION_CLIENT_INACTIVE');
    }
  }

  private toContext(appointment: AppointmentClinicalContext) {
    const clientName = fullName(appointment.paciente.client.person) || appointment.paciente.client.id;
    return {
      appointmentId: appointment.id,
      appointmentStatus: appointment.estado,
      appointmentDate: appointment.fechaHora.toISOString(),
      canStart: appointment.estado === 'CONFIRMADA' && !appointment.clinicalAttention,
      canRegister: appointment.estado === 'EN_CURSO' && !appointment.clinicalAttention,
      patient: {
        id: appointment.paciente.id,
        name: appointment.paciente.name,
        status: appointment.paciente.status,
      },
      client: {
        id: appointment.paciente.client.id,
        name: clientName,
        status: appointment.paciente.client.status,
      },
      clinicalHistory: appointment.paciente.clinicalHistory
        ? { id: appointment.paciente.clinicalHistory.id, historyNumber: appointment.paciente.clinicalHistory.historyNumber }
        : null,
      clinicalAttention: appointment.clinicalAttention
        ? {
            id: appointment.clinicalAttention.id,
            reasonForVisit: appointment.clinicalAttention.reasonForVisit,
            diagnosis: appointment.clinicalAttention.diagnosis,
            observations: appointment.clinicalAttention.observations,
            createdAt: appointment.clinicalAttention.createdAt.toISOString(),
            createdAtLabel: ecuadorDateTime(appointment.clinicalAttention.createdAt),
          }
        : null,
    };
  }

  private alreadyRegistered(existingAttentionId?: string) {
    return new ApiException(
      CLINICAL_ATTENTION_MESSAGES.alreadyRegistered,
      409,
      existingAttentionId ? [existingAttentionId] : [],
      'CLINICAL_ATTENTION_ALREADY_REGISTERED',
    );
  }

  private concurrency() {
    return new ApiException(CLINICAL_ATTENTION_MESSAGES.concurrency, 409, [], 'CLINICAL_ATTENTION_CONCURRENCY');
  }

  private notFound() {
    return new ApiException(CLINICAL_ATTENTION_MESSAGES.notFound, 404, ['appointmentId'], 'APPOINTMENT_NOT_FOUND');
  }

  private assertUuid(id: string) {
    if (!UUID_PATTERN.test(id)) throw this.notFound();
  }
}
