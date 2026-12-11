// Reglas de los datos de un servicio de atención. Se validan aquí, y no con
// decoradores del DTO, para devolver el mensaje exacto de cada campo.

export const NOMBRE_MAX = 150;
export const DESCRIPCION_MAX = 500;
export const DURACION_OPCIONES = [30, 60, 90, 120, 150, 180, 210, 240] as const;
export const DURACION_PREDETERMINADA = 30;

export const CLINIC_SERVICE_MESSAGES = {
  nombreRequired: 'Ingrese el nombre del servicio',
  nombreTooLong: `El nombre no puede superar ${NOMBRE_MAX} caracteres`,
  descripcionRequired: 'Ingrese la descripción del servicio',
  descripcionTooLong: `La descripción no puede superar ${DESCRIPCION_MAX} caracteres`,
  duracionInvalid: 'Seleccione una duración máxima en períodos de 30 minutos (hasta 4 horas)',
  duplicated: 'Ya existe un servicio con ese nombre',
  notFound: 'El servicio no existe',
  noChanges: 'No hay cambios para guardar',
  alreadyInactive: 'El servicio ya se encuentra inactivo',
  concurrentStatusChange: 'El estado del servicio fue modificado por otro usuario. Actualice la vista',
  alreadyActive: 'El servicio ya está activo',
  invalid: 'Revise los datos del servicio',
} as const;

export type ClinicServiceInput = {
  nombre?: unknown;
  descripcion?: unknown;
  duracionMaximaMin?: unknown;
};

export type ClinicServiceField = 'nombre' | 'descripcion' | 'duracionMaximaMin';

export type ValidClinicService = {
  nombre: string;
  descripcion: string;
  duracionMaximaMin: number;
};

export type ClinicServiceValidation =
  | { valid: true; value: ValidClinicService; errors: Record<string, never> }
  | { valid: false; value: null; errors: Partial<Record<ClinicServiceField, string>> };

const text = (value: unknown) => (typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '');

export function validateClinicServiceInput(input: ClinicServiceInput): ClinicServiceValidation {
  const errors: Partial<Record<ClinicServiceField, string>> = {};
  const nombre = text(input.nombre);
  const descripcion = typeof input.descripcion === 'string' ? input.descripcion.trim() : '';

  if (!nombre) errors.nombre = CLINIC_SERVICE_MESSAGES.nombreRequired;
  else if (nombre.length > NOMBRE_MAX) errors.nombre = CLINIC_SERVICE_MESSAGES.nombreTooLong;

  if (!descripcion) errors.descripcion = CLINIC_SERVICE_MESSAGES.descripcionRequired;
  else if (descripcion.length > DESCRIPCION_MAX) errors.descripcion = CLINIC_SERVICE_MESSAGES.descripcionTooLong;

  // La duración máxima la usan el registro y la modificación de citas; si no se envía, se usa 30 minutos.
  const duracion = input.duracionMaximaMin === undefined || input.duracionMaximaMin === null || input.duracionMaximaMin === ''
    ? DURACION_PREDETERMINADA
    : Number(input.duracionMaximaMin);
  if (!(DURACION_OPCIONES as readonly number[]).includes(duracion)) {
    errors.duracionMaximaMin = CLINIC_SERVICE_MESSAGES.duracionInvalid;
  }

  if (Object.keys(errors).length > 0) return { valid: false, value: null, errors };
  return { valid: true, value: { nombre, descripcion, duracionMaximaMin: duracion }, errors: {} };
}
