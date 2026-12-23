import type { AppointmentPrescription } from '../repositories/prescription.repository.js';
import { clinicDateTime, PRESCRIPTION_MESSAGES } from './prescription-rules.js';

type PersonName = { firstName: string; lastName: string } | null | undefined;

const fullName = (person: PersonName) => [person?.firstName, person?.lastName].filter(Boolean).join(' ').trim();

const userView = (user: { id: string; person: PersonName } | null) =>
  user ? { id: user.id, name: fullName(user.person) || user.id } : null;

// La receta solo se edita mientras la cita está "En curso" y sin atención guardada (HU-34, Esc. 4 y 5).
export function readOnlyReason(appointment: Pick<AppointmentPrescription, 'estado' | 'clinicalAttention'>) {
  if (appointment.clinicalAttention || appointment.estado === 'FINALIZADA') return PRESCRIPTION_MESSAGES.readOnly;
  if (appointment.estado !== 'EN_CURSO') return PRESCRIPTION_MESSAGES.notInCourse;
  return null;
}

export function toPrescriptionView(appointment: AppointmentPrescription) {
  const reason = readOnlyReason(appointment);
  const prescription = appointment.prescription;
  const client = appointment.paciente.client;

  return {
    appointmentId: appointment.id,
    appointmentStatus: appointment.estado,
    editable: reason === null,
    readOnlyReason: reason,
    clinicalAttentionId: appointment.clinicalAttention?.id ?? null,
    patient: { id: appointment.paciente.id, name: appointment.paciente.name },
    client: { id: client.id, name: fullName(client.person) || client.id },
    prescription: prescription
      ? {
          id: prescription.id,
          generalIndications: prescription.generalIndications,
          observations: prescription.observations,
          issuedAt: prescription.createdAt.toISOString(),
          issuedAtLabel: clinicDateTime(prescription.createdAt),
          issuedBy: userView(prescription.createdBy),
          updatedAt: prescription.updatedBy ? prescription.updatedAt.toISOString() : null,
          updatedAtLabel: prescription.updatedBy ? clinicDateTime(prescription.updatedAt) : null,
          updatedBy: userView(prescription.updatedBy),
          items: prescription.items.map((item) => ({
            id: item.id,
            position: item.position,
            medicationName: item.medicationName,
            presentation: item.presentation,
            concentration: item.concentration,
            doseAmount: Number(item.doseAmount.toString()),
            doseUnit: item.doseUnit,
            route: item.route,
            frequency: item.frequency,
            duration: item.duration,
          })),
        }
      : null,
  };
}

export type PrescriptionView = ReturnType<typeof toPrescriptionView>;
