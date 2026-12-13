import { ApiError } from '../../infrastructure/api/http-client';
import { isValidIdentification } from '../../common/validation/identification';
import type { RegisteredUser, UpdateUserInput, UserDetail } from './types';

export const MISSING_FIELDS = 'Complete los campos obligatorios';
export const INVALID_IDENTIFICATION = 'La cédula debe tener 10 dígitos válidos';
export const INVALID_EMAIL = 'Ingrese un correo electrónico válido';
export const INVALID_PHONE = 'Ingrese un teléfono válido';
export const MAIL_FAILED = 'Usuario registrado, pero no se pudo enviar el correo. Verifique la dirección y reenvíe las credenciales';
const REGISTERED = 'Usuario registrado correctamente';
// Mensajes de los criterios de aceptación de HU-53.
export const INVALID_FORMAT = 'Formato no válido';
export const UPDATED = 'Datos actualizados correctamente';
export const NOTICE_FAILED = 'No se pudo enviar el aviso al correo anterior';
const NAME_MIN = 2;
const NAME_MAX = 100;
// Límites de los campos del formulario. El teléfono admite separadores mientras se escribe; la API lo guarda sin ellos.
export const USER_FIELD_LIMITS = { name: NAME_MAX, email: 255, phone: 20 } as const;
export const PHONE_PLACEHOLDER = '0991234567';
// Código de país del teléfono: se puede cambiar a mano; por defecto, Ecuador.
export const DEFAULT_PHONE_CODE = '+593';
const PHONE_CODE_PATTERN = /^\+[1-9]\d{0,3}$/;
// Códigos que se reconocen al separar un teléfono guardado; los demás se muestran completos en el número.
const KNOWN_PHONE_CODES = ['+593', '+591', '+595', '+598', '+1', '+7', '+33', '+34', '+39', '+44', '+49', '+51', '+52', '+53', '+54', '+55', '+56', '+57', '+58']
  .sort((a, b) => b.length - a.length);

// Deja en el código de país un "+" y hasta 4 dígitos.
export function sanitizePhoneCode(value: string): string {
  return `+${value.replace(/\D/g, '')}`.slice(0, 5);
}

// Une el código de país y el número en el teléfono que se envía a la API. Con el código de Ecuador, un número que
// empieza por 0 se envía como nacional; con cualquier otro, en formato internacional y sin el 0 inicial.
// Un número escrito ya con "+" se envía tal cual.
export function composePhone(code: string, number: string): string {
  const value = number.trim();
  if (!value || value.startsWith('+')) return value;
  if (code === DEFAULT_PHONE_CODE && value.startsWith('0')) return value;
  return `${code} ${value.replace(/^0/, '')}`;
}

// Separa un teléfono guardado en código de país y número para llenar el formulario.
export function splitPhone(phone: string | null | undefined): { phoneCode: string; phone: string } {
  const value = phone?.trim() ?? '';
  if (!value.startsWith('+')) return { phoneCode: DEFAULT_PHONE_CODE, phone: value };
  const code = KNOWN_PHONE_CODES.find((candidate) => value.startsWith(candidate));
  return code ? { phoneCode: code, phone: value.slice(code.length) } : { phoneCode: DEFAULT_PHONE_CODE, phone: value };
}

function isValidPhoneInput(code: string, number: string): boolean {
  if (!number.trim()) return true;
  if (!number.trim().startsWith('+') && !PHONE_CODE_PATTERN.test(code)) return false;
  return isValidPhone(composePhone(code, number));
}

// Deja en el teléfono solo dígitos, un "+" inicial y separadores (espacio, guion, paréntesis, punto), hasta 20 caracteres.
export function sanitizePhone(value: string): string {
  const plus = value.trimStart().startsWith('+') ? '+' : '';
  const rest = value.replace(/[^\d\s\-().]/g, '').replace(/^\s+/, '');
  return `${plus}${rest}`.slice(0, USER_FIELD_LIMITS.phone);
}

// Misma regla que la API (HU-51 y HU-53): nacional de 10 dígitos que empieza por 0, o internacional con "+",
// código de país y número (8 a 15 dígitos).
const NATIONAL_PHONE = /^0\d{9}$/;
const INTERNATIONAL_PHONE = /^\+[1-9]\d{7,14}$/;

export function isValidPhone(value: string): boolean {
  const number = value.trim().replace(/[\s\-().]/g, '');
  return NATIONAL_PHONE.test(number) || INTERNATIONAL_PHONE.test(number);
}
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export type FieldName = 'identification' | 'firstName' | 'lastName' | 'email' | 'phone' | 'roles';
export type FieldErrors = Partial<Record<FieldName, string>>;
export type Form = {
  identification: string; firstName: string; lastName: string; email: string; phoneCode: string; phone: string; roles: string[];
};

// Errores por campo antes de llamar a la API; vacío significa que el formulario puede enviarse.
export function validateRegistration(form: Form): { errors: FieldErrors; missing: boolean } {
  const errors: FieldErrors = {};
  let missing = false;
  const required: [FieldName, string][] = [
    ['identification', form.identification.trim()],
    ['firstName', form.firstName.trim()],
    ['lastName', form.lastName.trim()],
    ['email', form.email.trim()],
    ['phone', form.phone.trim()],
    ['roles', form.roles.length > 0 ? 'x' : ''],
  ];
  for (const [field, value] of required) {
    if (!value) {
      errors[field] = MISSING_FIELDS;
      missing = true;
    }
  }
  if (!errors.identification && !isValidIdentification(form.identification.trim())) errors.identification = INVALID_IDENTIFICATION;
  if (!errors.email && !EMAIL_PATTERN.test(form.email.trim())) errors.email = INVALID_EMAIL;
  if (!errors.phone && !isValidPhoneInput(form.phoneCode, form.phone)) errors.phone = INVALID_PHONE;
  return { errors, missing };
}

export type EditForm = { firstName: string; lastName: string; email: string; phoneCode: string; phone: string };

// Formulario de edición (HU-53): nombre, apellido, correo y teléfono obligatorios (nombre y apellido de 2 a 100
// caracteres; teléfono con el formato del registro).
export function validateUserUpdate(form: EditForm): { errors: FieldErrors; missing: boolean } {
  const errors: FieldErrors = {};
  let missing = false;
  for (const field of ['firstName', 'lastName', 'email', 'phone'] as const) {
    if (!form[field].trim()) {
      errors[field] = MISSING_FIELDS;
      missing = true;
    }
  }
  for (const field of ['firstName', 'lastName'] as const) {
    const length = form[field].trim().length;
    if (!errors[field] && (length < NAME_MIN || length > NAME_MAX)) errors[field] = INVALID_FORMAT;
  }
  if (!errors.email && !EMAIL_PATTERN.test(form.email.trim())) errors.email = INVALID_FORMAT;
  if (!errors.phone && !isValidPhoneInput(form.phoneCode, form.phone)) errors.phone = INVALID_FORMAT;
  return { errors, missing };
}

export function buildUserUpdateInput(form: EditForm): UpdateUserInput {
  return {
    firstName: form.firstName.trim(),
    lastName: form.lastName.trim(),
    email: form.email.trim(),
    phone: composePhone(form.phoneCode, form.phone),
  };
}

export function toEditForm(user: Pick<UserDetail, 'firstName' | 'lastName' | 'email' | 'phone'>): EditForm {
  return { firstName: user.firstName, lastName: user.lastName, email: user.email, ...splitPhone(user.phone) };
}

// Traduce el rechazo de la API a un aviso y a los campos que se resaltan.
export function describeApiError(cause: unknown): { message: string; errors: FieldErrors } {
  if (!(cause instanceof ApiError)) {
    return { message: 'No se pudo conectar con el servidor. Intente nuevamente.', errors: {} };
  }
  const errors: FieldErrors = {};
  if (cause.code === 'USER_IDENTIFICATION_TAKEN') errors.identification = cause.message;
  else if (cause.code === 'USER_EMAIL_TAKEN') errors.email = cause.message;
  else if (cause.code === 'USER_INVALID_ROLES') errors.roles = cause.message;
  else {
    const fields: FieldName[] = ['identification', 'firstName', 'lastName', 'email', 'phone', 'roles'];
    for (const field of cause.errors) {
      if ((fields as string[]).includes(field)) errors[field as FieldName] = cause.message;
    }
  }
  return { message: cause.message, errors };
}

// Aviso que se muestra tras registrar: advertencia si faltó enviar las credenciales; éxito en los demás casos.
export function registrationOutcome(user: Pick<RegisteredUser, 'existingPerson' | 'passwordAssigned' | 'credentialsSent'>): { type: 'success' | 'warning'; message: string } {
  if (user.passwordAssigned && !user.credentialsSent) return { type: 'warning', message: MAIL_FAILED };
  const reused = user.existingPerson ? ' La persona ya existía: se agregaron los roles a su cuenta.' : '';
  return { type: 'success', message: `${REGISTERED}.${reused}` };
}
