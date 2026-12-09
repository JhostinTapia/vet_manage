import type { ClinicServiceDraft } from './types';

// Mismos mensajes y límites que la API (clinic-service-input.ts).
export const NOMBRE_MAX = 150;
export const DESCRIPCION_MAX = 500;
export const DURACION_OPCIONES = [30, 60, 90, 120, 150, 180, 210, 240];

export const CLINIC_SERVICE_MESSAGES = {
  nombreRequired: 'Ingrese el nombre del servicio',
  nombreTooLong: `El nombre no puede superar ${NOMBRE_MAX} caracteres`,
  descripcionRequired: 'Ingrese la descripción del servicio',
  descripcionTooLong: `La descripción no puede superar ${DESCRIPCION_MAX} caracteres`,
  duracionInvalid: 'Seleccione una duración máxima en períodos de 30 minutos (hasta 4 horas)',
  duplicated: 'Ya existe un servicio con ese nombre',
} as const;

export type ClinicServiceForm = { nombre: string; descripcion: string; duracionMaximaMin: string };
export type ClinicServiceField = keyof ClinicServiceForm;
export type ClinicServiceFieldErrors = Partial<Record<ClinicServiceField, string>>;

export const EMPTY_CLINIC_SERVICE_FORM: ClinicServiceForm = { nombre: '', descripcion: '', duracionMaximaMin: '30' };

export function validateClinicServiceForm(form: ClinicServiceForm):
  | { valid: true; value: ClinicServiceDraft; errors: ClinicServiceFieldErrors }
  | { valid: false; value: null; errors: ClinicServiceFieldErrors } {
  const errors: ClinicServiceFieldErrors = {};
  const nombre = form.nombre.trim().replace(/\s+/g, ' ');
  const descripcion = form.descripcion.trim();
  const duracion = Number(form.duracionMaximaMin);

  if (!nombre) errors.nombre = CLINIC_SERVICE_MESSAGES.nombreRequired;
  else if (nombre.length > NOMBRE_MAX) errors.nombre = CLINIC_SERVICE_MESSAGES.nombreTooLong;
  if (!descripcion) errors.descripcion = CLINIC_SERVICE_MESSAGES.descripcionRequired;
  else if (descripcion.length > DESCRIPCION_MAX) errors.descripcion = CLINIC_SERVICE_MESSAGES.descripcionTooLong;
  if (!DURACION_OPCIONES.includes(duracion)) errors.duracionMaximaMin = CLINIC_SERVICE_MESSAGES.duracionInvalid;

  if (Object.keys(errors).length > 0) return { valid: false, value: null, errors };
  return { valid: true, value: { nombre, descripcion, duracionMaximaMin: duracion }, errors };
}

const FIELD_BY_MESSAGE: Record<string, ClinicServiceField> = {
  [CLINIC_SERVICE_MESSAGES.nombreRequired]: 'nombre',
  [CLINIC_SERVICE_MESSAGES.nombreTooLong]: 'nombre',
  [CLINIC_SERVICE_MESSAGES.duplicated]: 'nombre',
  [CLINIC_SERVICE_MESSAGES.descripcionRequired]: 'descripcion',
  [CLINIC_SERVICE_MESSAGES.descripcionTooLong]: 'descripcion',
  [CLINIC_SERVICE_MESSAGES.duracionInvalid]: 'duracionMaximaMin',
};

// Ubica los mensajes de la API debajo de su campo.
export function mapApiErrorsToFields(messages: string[]): ClinicServiceFieldErrors {
  const errors: ClinicServiceFieldErrors = {};
  for (const message of messages) {
    const field = FIELD_BY_MESSAGE[message];
    if (field && !errors[field]) errors[field] = message;
  }
  return errors;
}
