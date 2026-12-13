import { isValidIdentification } from '../../common/validation/identification';
import { ApiError } from '../../infrastructure/api/http-client';
import { CLIENT_ROLE } from './types';
import type { ClientListItem, IdentificationType, RegisteredClient, RegisterClientInput, UpdateClientInput } from './types';

export const MISSING_FIELDS = 'Por favor, complete todos los campos obligatorios';
export const INVALID_IDENTIFICATION = 'Número de cédula no válido';
export const INVALID_RUC = 'Número de RUC no válido';
export const INVALID_EMAIL = 'Por favor, ingrese un correo electrónico válido';
export const INVALID_PHONE = 'Por favor, ingrese un teléfono de contacto válido';
export const INVALID_NAME = 'El primer nombre y el primer apellido deben tener entre 3 y 100 caracteres';
export const ADDRESS_REQUIRED = 'La dirección es obligatoria';
export const INVALID_ADDRESS = 'Dirección no válida';
export const UPDATED = 'Datos actualizados correctamente';
export const EMAIL_LOCKED_HINT = 'Este cliente también es parte del personal: solo el Administrador puede cambiar su correo';
export const MAIL_FAILED = 'Cliente registrado, pero no se pudo enviar el correo. Verifique la dirección y reenvíe las credenciales';
export const DEFAULT_PHONE_CODE = '+593';
const REGISTERED = 'Cliente registrado exitosamente';
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
// Código de país: "+" y de 1 a 3 dígitos. Teléfono de contacto: solo dígitos, de 7 a 12 (HU-01 y HU-02).
const PHONE_CODE_PATTERN = /^\+[1-9]\d{0,2}$/;
const PHONE_PATTERN = /^\d{7,12}$/;
const NAME_MIN = 3;
const NAME_MAX = 100;
const ADDRESS_MAX = 255;
export const PHONE_MAX = 12;

export const IDENTIFICATION_LABELS: Record<IdentificationType, string> = { CEDULA: 'Cédula', RUC: 'RUC' };
export const IDENTIFICATION_LENGTH: Record<IdentificationType, number> = { CEDULA: 10, RUC: 13 };

// El teléfono solo admite números. No se recorta la longitud: con menos o más dígitos la validación muestra
// el mensaje en lugar de guardar un número recortado.
export function sanitizePhone(value: string): string {
  return value.replace(/\D/g, '');
}

// El código de país siempre empieza por "+" y lleva hasta 3 dígitos.
export function sanitizePhoneCode(value: string): string {
  return `+${value.replace(/\D/g, '')}`.slice(0, 4);
}

// Teléfono para mostrar en la ficha: código de país y número.
export function formatPhone(client: Pick<ClientListItem, 'phoneCountryCode' | 'phone'>): string {
  if (!client.phone) return '—';
  return client.phoneCountryCode ? `${client.phoneCountryCode} ${client.phone}` : client.phone;
}

// RUC ecuatoriano: 13 dígitos, provincia válida, establecimiento distinto de 000. Persona natural (tercer
// dígito 0-5): los 10 primeros dígitos son una cédula válida; entidad pública (6) y sociedad (9): estructura.
export function isValidRuc(value: string): boolean {
  if (!/^\d{13}$/.test(value)) return false;
  const province = Number(value.slice(0, 2));
  if ((province < 1 || province > 24) && province !== 30) return false;
  if (value.slice(10) === '000') return false;
  const third = Number(value[2]);
  if (third < 6) return isValidIdentification(value.slice(0, 10));
  return third === 6 || third === 9;
}

export type FieldName =
  | 'identificationType' | 'identification' | 'firstName' | 'lastName' | 'email' | 'phoneCountryCode' | 'phone' | 'address' | 'roles';
export type FieldErrors = Partial<Record<FieldName, string>>;
export type Form = {
  identificationType: IdentificationType;
  identification: string;
  firstName: string;
  lastName: string;
  email: string;
  phoneCountryCode: string;
  phone: string;
  address: string;
};
export type Validation = { errors: FieldErrors; missing: boolean; message: string | null };

export type EditForm = Omit<Form, 'identificationType' | 'identification'>;

// Datos de contacto (HU-01 y HU-02): todos obligatorios. Si solo falta la dirección se usa su propio mensaje.
function validateContact(form: EditForm, errors: FieldErrors, alsoMissing: boolean): Validation {
  const required: [FieldName, string][] = [
    ['firstName', form.firstName.trim()],
    ['lastName', form.lastName.trim()],
    ['email', form.email.trim()],
    ['phoneCountryCode', form.phoneCountryCode.trim()],
    ['phone', form.phone.trim()],
  ];
  let missing = alsoMissing;
  for (const [field, value] of required) {
    if (!value) {
      errors[field] = MISSING_FIELDS;
      missing = true;
    }
  }
  const address = form.address.trim();
  if (!address) errors.address = missing ? MISSING_FIELDS : ADDRESS_REQUIRED;
  else if (address.length > ADDRESS_MAX) errors.address = INVALID_ADDRESS;

  const outOfRange = (name: string) => name.length < NAME_MIN || name.length > NAME_MAX;
  if (!errors.firstName && outOfRange(form.firstName.trim())) errors.firstName = INVALID_NAME;
  if (!errors.lastName && outOfRange(form.lastName.trim())) errors.lastName = INVALID_NAME;
  if (!errors.email && !EMAIL_PATTERN.test(form.email.trim())) errors.email = INVALID_EMAIL;
  if (!errors.phoneCountryCode && !PHONE_CODE_PATTERN.test(form.phoneCountryCode.trim())) errors.phoneCountryCode = INVALID_PHONE;
  if (!errors.phone && !PHONE_PATTERN.test(form.phone.trim())) errors.phone = INVALID_PHONE;

  const messages = Object.values(errors).filter(Boolean) as string[];
  return { errors, missing, message: missing ? MISSING_FIELDS : messages[0] ?? null };
}

// Errores por campo antes de llamar a la API (HU-01); sin errores, el formulario puede enviarse.
export function validateRegistration(form: Form): Validation {
  const errors: FieldErrors = {};
  const identification = form.identification.trim();
  if (!form.identificationType) errors.identificationType = MISSING_FIELDS;
  if (!identification) errors.identification = MISSING_FIELDS;
  else if (form.identificationType === 'CEDULA' && !isValidIdentification(identification)) errors.identification = INVALID_IDENTIFICATION;
  else if (form.identificationType === 'RUC' && !isValidRuc(identification)) errors.identification = INVALID_RUC;
  const validation = validateContact(form, errors, !form.identificationType || !identification);
  // Un error de identificación se anuncia antes que los de contacto, como en la API.
  if (!validation.missing && errors.identification) validation.message = errors.identification;
  return validation;
}

// Formulario de edición (HU-02): mismas reglas que el registro, sin el tipo ni el número de identificación,
// que no se pueden cambiar.
export function validateClientUpdate(form: EditForm): Validation {
  return validateContact(form, {}, false);
}

export function buildClientUpdateInput(form: EditForm): UpdateClientInput {
  return {
    firstName: form.firstName.trim(),
    lastName: form.lastName.trim(),
    email: form.email.trim(),
    phoneCountryCode: form.phoneCountryCode.trim(),
    phone: form.phone.trim(),
    address: form.address.trim(),
  };
}

export function toEditForm(
  client: Pick<ClientListItem, 'firstName' | 'lastName' | 'email' | 'phoneCountryCode' | 'phone' | 'address'>,
): EditForm {
  return {
    firstName: client.firstName,
    lastName: client.lastName,
    email: client.email,
    phoneCountryCode: client.phoneCountryCode ?? DEFAULT_PHONE_CODE,
    phone: client.phone ?? '',
    address: client.address ?? '',
  };
}

// El correo es el de inicio de sesión: si la persona tiene un rol del personal, solo lo cambia el Administrador.
export function isEmailLocked(client: Pick<ClientListItem, 'roles'>): boolean {
  return client.roles.some((role) => role.name !== CLIENT_ROLE);
}

// El rol de cliente es fijo: se envía siempre, independientemente de la UI.
export function buildClientInput(form: Form): RegisterClientInput {
  return {
    identificationType: form.identificationType,
    identification: form.identification.trim(),
    firstName: form.firstName.trim(),
    lastName: form.lastName.trim(),
    email: form.email.trim(),
    phoneCountryCode: form.phoneCountryCode.trim(),
    phone: form.phone.trim(),
    address: form.address.trim(),
    roles: [CLIENT_ROLE],
  };
}

// Traduce el rechazo de la API a un aviso y a los campos que se resaltan.
export function describeApiError(cause: unknown): { message: string; errors: FieldErrors } {
  if (!(cause instanceof ApiError)) {
    return { message: 'No se pudo conectar con el servidor. Intente nuevamente.', errors: {} };
  }
  const errors: FieldErrors = {};
  const fields: FieldName[] = [
    'identificationType', 'identification', 'firstName', 'lastName', 'email', 'phoneCountryCode', 'phone', 'address', 'roles',
  ];
  if (cause.code === 'CLIENT_EMAIL_TAKEN') errors.email = cause.message;
  else if (cause.code === 'CLIENT_IDENTIFICATION_TAKEN' && cause.errors.length === 0) errors.identification = cause.message;
  else {
    for (const field of cause.errors) {
      if ((fields as string[]).includes(field)) errors[field as FieldName] = cause.message;
    }
  }
  return { message: cause.message, errors };
}

// Aviso que se muestra tras registrar: advertencia si faltó enviar las credenciales; éxito en los demás casos.
export function registrationOutcome(client: Pick<RegisteredClient, 'existingPerson' | 'passwordAssigned' | 'credentialsSent'>): { type: 'success' | 'warning'; message: string } {
  if (client.passwordAssigned && !client.credentialsSent) return { type: 'warning', message: MAIL_FAILED };
  return { type: 'success', message: REGISTERED };
}
