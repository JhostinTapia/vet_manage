import { isEmail } from 'class-validator';
import { ApiException } from '../../../common/errors/api-exception.js';

// Mensajes de los criterios de aceptación de HU-53.
export const USER_CONTACT_MESSAGES = {
  missing: 'Complete los campos obligatorios',
  invalidFormat: 'Formato no válido',
} as const;

const NAME_MIN = 2;
const NAME_MAX = 100;
const EMAIL_MAX = 255;

// Teléfono del personal (HU-51 y HU-53): nacional de 10 dígitos que empieza por 0, o internacional con "+",
// código de país y número (8 a 15 dígitos, E.164). Se aceptan espacios, guiones, paréntesis y puntos como separadores.
const NATIONAL_PHONE = /^0\d{9}$/;
const INTERNATIONAL_PHONE = /^\+[1-9]\d{7,14}$/;
const PHONE_SEPARATORS = /[\s\-().]/g;

// Devuelve el teléfono sin separadores, null si llega vacío, o undefined si el formato no es válido.
export function normalizeUserPhone(value: unknown): string | null | undefined {
  const raw = text(value);
  if (!raw) return null;
  const number = raw.replace(PHONE_SEPARATORS, '');
  return NATIONAL_PHONE.test(number) || INTERNATIONAL_PHONE.test(number) ? number : undefined;
}

export type UserContactInput = {
  firstName?: unknown;
  lastName?: unknown;
  email?: unknown;
  phone?: unknown;
};

export type UserContact = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
};

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

// Normaliza (sin espacios, correo en minúsculas, teléfono sin separadores) y valida; todos los campos son obligatorios; lanza ApiException con los campos rechazados.
export function validateUserContact(input: UserContactInput): UserContact {
  const firstName = text(input.firstName);
  const lastName = text(input.lastName);
  const email = text(input.email).toLowerCase();
  const phone = normalizeUserPhone(input.phone);

  const missing = [!firstName && 'firstName', !lastName && 'lastName', !email && 'email', phone === null && 'phone']
    .filter((field): field is string => Boolean(field));
  if (missing.length > 0) {
    throw new ApiException(USER_CONTACT_MESSAGES.missing, 400, missing, 'USER_MISSING_FIELDS');
  }

  if (email.length > EMAIL_MAX || !isEmail(email)) {
    throw new ApiException(USER_CONTACT_MESSAGES.invalidFormat, 400, ['email'], 'USER_INVALID_EMAIL');
  }
  if (phone === undefined) {
    throw new ApiException(USER_CONTACT_MESSAGES.invalidFormat, 400, ['phone'], 'USER_INVALID_PHONE');
  }
  const outOfRange = (name: string) => name.length < NAME_MIN || name.length > NAME_MAX;
  const invalidNames = [outOfRange(firstName) && 'firstName', outOfRange(lastName) && 'lastName']
    .filter((field): field is string => Boolean(field));
  if (invalidNames.length > 0) {
    throw new ApiException(USER_CONTACT_MESSAGES.invalidFormat, 400, invalidNames, 'USER_INVALID_NAME');
  }

  return { firstName, lastName, email, phone };
}
