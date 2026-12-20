import { Injectable } from '@nestjs/common';
import { PrescriptionRepository } from '../repositories/prescription.repository.js';
import { appointmentNotFound, assertAppointmentId } from './appointment-id.js';
import { toPrescriptionView } from './prescription-response.js';

// Receta de la atención clínica de una cita (HU-34). Devuelve prescription = null si aún no existe.
@Injectable()
export class GetAppointmentPrescriptionService {
  constructor(private readonly repository: PrescriptionRepository) {}

  async get(appointmentId: string) {
    assertAppointmentId(appointmentId);
    const appointment = await this.repository.findByAppointment(appointmentId);
    if (!appointment) throw appointmentNotFound();
    return toPrescriptionView(appointment);
  }
}
