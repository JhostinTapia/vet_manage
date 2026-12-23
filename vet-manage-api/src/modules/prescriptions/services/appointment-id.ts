import { ApiException } from '../../../common/errors/api-exception.js';
import { PRESCRIPTION_MESSAGES } from './prescription-rules.js';

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function appointmentNotFound() {
  return new ApiException(PRESCRIPTION_MESSAGES.notFound, 404, ['appointmentId'], 'APPOINTMENT_NOT_FOUND');
}

export function assertAppointmentId(id: string) {
  if (!UUID_PATTERN.test(id)) throw appointmentNotFound();
}
