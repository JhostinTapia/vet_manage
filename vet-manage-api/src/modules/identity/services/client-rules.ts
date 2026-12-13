import { isEmail } from 'class-validator';
import { ApiException } from '../../../common/errors/api-exception.js';
import { isValidIdentification } from '../../../common/validation/identification.js';

// Mensajes de los criterios de aceptación de HU-01 (registrar) y HU-02 (actualizar) del cliente.
export const CLIENT_MESSAGES = {
  registered: 'Cliente registrado exitosamente',
  mailFailed: 'Cliente registrado, pero no se pudo enviar el correo. Verifique la dirección y reenvíe las credenciales',
  missing: 'Por favor, complete todos los campos obligatorios',
  invalidIdentificationType: 'Seleccione un tipo de identificación válido',
  invalidIdentification: 'Número de cédula no válido',
  invalidRuc: 'Número de RUC no válido',
  invalidEmail: 'Por favor, ingrese un correo electrónico válido',
  invalidPhone: 'Por favor, ingrese un teléfono de contacto válido',
  invalidName: 'El primer nombre y el primer apellido deben tener entre 3 y 100 caracteres',
  missingClientRole: 'No se encontró el rol de cliente activo',
  addressRequired: 'La dirección es obligatoria',
  invalidAddress: 'Dirección no válida',
  identificationTaken: 'Número de identificación ya registrado',
  emailTaken: 'El correo ya se encuentra registrado',
} as const;

export const IDENTIFICATION_TYPES = ['CEDULA', 'RUC'] as const;
export type IdentificationType = (typeof IDENTIFICATION_TYPES)[number];

const NAME_MIN = 3;
const NAME_MAX = 100;
const EMAIL_MAX = 255;
const ADDRESS_MAX = 255;
// Código de país: "+" seguido de 1 a 3 dígitos. Teléfono de contacto: solo dígitos, de 7 a 12.
const PHONE_CODE_PATTERN = /^\+[1-9]\d{0,2}$/;
const PHONE_PATTERN = /^\d{7,12}$/;
export const DEFAULT_PHONE_COUNTRY_CODE = '+593';

export const CLIENT_CONTACT_LIMITS = {
  phonePattern: PHONE_PATTERN,
  phoneCodePattern: PHONE_CODE_PATTERN,
  nameMin: NAME_MIN,
  nameMax: NAME_MAX,
  emailMax: EMAIL_MAX,
  addressMax: ADDRESS_MAX,
} as const;

// RUC ecuatoriano de 13 dígitos: provincia 01-24 o 30, establecimiento distinto de 000 y tercer dígito válido.
// Persona natural (tercer dígito 0-5): los 10 primeros dígitos son una cédula válida.
// Entidad pública (6) y sociedad privada (9): se valida la estructura, no el dígito verificador, porque el SRI
// emite RUC de sociedades que no cumplen el módulo 11.
export function isValidRuc(value: string): boolean {
  if (!/^\d{13}$/.test(value)) return false;
  const province = Number(value.slice(0, 2));
  if ((province < 1 || province > 24) && province !== 30) return false;
  if (value.slice(10) === '000') return false;
  const third = Number(value[2]);
  if (third < 6) return isValidIdentification(value.slice(0, 10));
  return third === 6 || third === 9;
}

export type ClientContactInput = {
  firstName?: unknown;
  lastName?: unknown;
  email?: unknown;
  phoneCountryCode?: unknown;
  phone?: unknown;
  address?: unknown;
};

export type ClientContact = {
  firstName: string;
  lastName: string;
  email: string;
  phoneCountryCode: string;
  phone: string;
  address: string;
};

export type ClientIdentification = { identificationType: IdentificationType; identification: string };

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

// Datos de contacto del cliente (HU-01 y HU-02): todos obligatorios. Normaliza (sin espacios, correo en
// minúsculas) y valida; lanza ApiException con los campos rechazados.
export function validateClientContact(input: ClientContactInput): ClientContact {
  const firstName = text(input.firstName);
  const lastName = text(input.lastName);
  const email = text(input.email).toLowerCase();
  const phoneCountryCode = text(input.phoneCountryCode);
  const phone = text(input.phone);
  const address = text(input.address);

  const missing = [
    !firstName && 'firstName',
    !lastName && 'lastName',
    !email && 'email',
    !phoneCountryCode && 'phoneCountryCode',
    !phone && 'phone',
    !address && 'address',
  ].filter((field): field is string => Boolean(field));
  if (missing.length === 1 && missing[0] === 'address') {
    throw new ApiException(CLIENT_MESSAGES.addressRequired, 400, ['address'], 'CLIENT_ADDRESS_REQUIRED');
  }
  if (missing.length > 0) throw new ApiException(CLIENT_MESSAGES.missing, 400, missing, 'CLIENT_MISSING_FIELDS');

  if (email.length > EMAIL_MAX || !isEmail(email)) {
    throw new ApiException(CLIENT_MESSAGES.invalidEmail, 400, ['email'], 'CLIENT_INVALID_EMAIL');
  }
  const invalidPhone = [!PHONE_CODE_PATTERN.test(phoneCountryCode) && 'phoneCountryCode', !PHONE_PATTERN.test(phone) && 'phone']
    .filter((field): field is string => Boolean(field));
  if (invalidPhone.length > 0) {
    throw new ApiException(CLIENT_MESSAGES.invalidPhone, 400, invalidPhone, 'CLIENT_INVALID_PHONE');
  }
  if (address.length > ADDRESS_MAX) {
    throw new ApiException(CLIENT_MESSAGES.invalidAddress, 400, ['address'], 'CLIENT_INVALID_ADDRESS');
  }
  const outOfRange = (name: string) => name.length < NAME_MIN || name.length > NAME_MAX;
  const invalidNames = [outOfRange(firstName) && 'firstName', outOfRange(lastName) && 'lastName']
    .filter((field): field is string => Boolean(field));
  if (invalidNames.length > 0) {
    throw new ApiException(CLIENT_MESSAGES.invalidName, 400, invalidNames, 'CLIENT_INVALID_NAME');
  }

  return { firstName, lastName, email, phoneCountryCode, phone, address };
}

// Tipo y número de identificación del cliente (HU-01): cédula de 10 dígitos o RUC de 13.
export function validateClientIdentification(input: { identificationType?: unknown; identification?: unknown }): ClientIdentification {
  const identificationType = text(input.identificationType).toUpperCase();
  const identification = text(input.identification);

  const missing = [!identificationType && 'identificationType', !identification && 'identification']
    .filter((field): field is string => Boolean(field));
  if (missing.length > 0) throw new ApiException(CLIENT_MESSAGES.missing, 400, missing, 'CLIENT_MISSING_FIELDS');

  if (!(IDENTIFICATION_TYPES as readonly string[]).includes(identificationType)) {
    throw new ApiException(CLIENT_MESSAGES.invalidIdentificationType, 400, ['identificationType'], 'CLIENT_INVALID_IDENTIFICATION_TYPE');
  }
  if (identificationType === 'CEDULA' && !isValidIdentification(identification)) {
    throw new ApiException(CLIENT_MESSAGES.invalidIdentification, 400, ['identification'], 'CLIENT_INVALID_IDENTIFICATION');
  }
  if (identificationType === 'RUC' && !isValidRuc(identification)) {
    throw new ApiException(CLIENT_MESSAGES.invalidRuc, 400, ['identification'], 'CLIENT_INVALID_RUC');
  }

  return { identificationType: identificationType as IdentificationType, identification };
}

// Registro del cliente (HU-01): primero reúne todos los obligatorios vacíos (identificación y contacto) para
// resaltarlos juntos; luego valida la identificación y el contacto.
export function validateClientRegistration(
  input: ClientContactInput & { identificationType?: unknown; identification?: unknown },
): ClientIdentification & ClientContact {
  const missing = [
    !text(input.identificationType) && 'identificationType',
    !text(input.identification) && 'identification',
    !text(input.firstName) && 'firstName',
    !text(input.lastName) && 'lastName',
    !text(input.email) && 'email',
    !text(input.phoneCountryCode) && 'phoneCountryCode',
    !text(input.phone) && 'phone',
    !text(input.address) && 'address',
  ].filter((field): field is string => Boolean(field));
  if (missing.length > 1 || (missing.length === 1 && missing[0] !== 'address')) {
    throw new ApiException(CLIENT_MESSAGES.missing, 400, missing, 'CLIENT_MISSING_FIELDS');
  }

  return { ...validateClientIdentification(input), ...validateClientContact(input) };
}
