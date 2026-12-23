import { Injectable } from '@nestjs/common';
import { ApiException } from '../../../common/errors/api-exception.js';
import type { SavePrescriptionDto } from '../dtos/save-prescription.dto.js';
import { PrescriptionRepository } from '../repositories/prescription.repository.js';
import { appointmentNotFound, assertAppointmentId } from './appointment-id.js';
import { PRESCRIPTION_MESSAGES, validatePrescription } from './prescription-rules.js';
import { readOnlyReason, toPrescriptionView } from './prescription-response.js';

// Registra o actualiza la receta de la atención clínica en curso (HU-34, Esc. 1, 2, 3, 5 y 6).
// El listado de medicamentos llega completo y reemplaza al anterior.
@Injectable()
export class SaveAppointmentPrescriptionService {
  constructor(private readonly repository: PrescriptionRepository) {}

  async save(appointmentId: string, dto: SavePrescriptionDto, actorId: string, now = new Date()) {
    assertAppointmentId(appointmentId);
    const input = validatePrescription(dto);

    return this.repository.transaction(async (db) => {
      await this.repository.lockAppointment(appointmentId, db);
      const appointment = await this.repository.findByAppointment(appointmentId, db);
      if (!appointment) throw appointmentNotFound();

      const reason = readOnlyReason(appointment);
      if (reason) {
        const code = reason === PRESCRIPTION_MESSAGES.readOnly ? 'PRESCRIPTION_READ_ONLY' : 'PRESCRIPTION_INVALID_STATE';
        throw new ApiException(reason, 409, [], code);
      }

      await this.repository.save(
        {
          id: appointment.id,
          patientId: appointment.paciente.id,
          prescriptionId: appointment.prescription?.id ?? null,
        },
        input,
        actorId,
        now,
        db,
      );

      const saved = await this.repository.findByAppointment(appointmentId, db);
      if (!saved) throw appointmentNotFound();
      return toPrescriptionView(saved);
    });
  }
}
