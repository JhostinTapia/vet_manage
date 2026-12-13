import { describe, expect, it } from 'vitest';
import { ApiException } from '../../../common/errors/api-exception.js';
import { USER_CONTACT_MESSAGES, validateUserContact, type UserContactInput } from './user-contact-rules.js';

const valid = (overrides: UserContactInput = {}): UserContactInput => ({
  firstName: '  Carlos ',
  lastName: 'Pérez',
  email: '  Carlos.Perez@Correo.com ',
  phone: ' 0992222222 ',
  ...overrides,
});

function rejection(input: UserContactInput): ApiException {
  try {
    validateUserContact(input);
  } catch (error) {
    if (error instanceof ApiException) return error;
    throw error;
  }
  throw new Error('Se esperaba un rechazo');
}

describe('validateUserContact', () => {
  it('normaliza espacios y pasa el correo a minúsculas', () => {
    expect(validateUserContact(valid())).toEqual({
      firstName: 'Carlos',
      lastName: 'Pérez',
      email: 'carlos.perez@correo.com',
      phone: '0992222222',
    });
  });

  it.each([[''], ['   '], [undefined], [null]])('exige el teléfono cuando llega %j', (phone) => {
    const error = rejection(valid({ phone }));

    expect(error.message).toBe('Complete los campos obligatorios');
    expect(error.code).toBe('USER_MISSING_FIELDS');
    expect(error.errors).toEqual(['phone']);
  });

  it.each([
    ['0992222222', '0992222222'],
    ['099 222-2222', '0992222222'],
    ['+593992222222', '+593992222222'],
    ['+593 99 222 2222', '+593992222222'],
    ['+1 (305) 555-0123', '+13055550123'],
    ['+593 2 222 2222', '+59322222222'],
    ['+123456789012345', '+123456789012345'],
  ])('acepta el teléfono %j y lo guarda como %j', (phone, stored) => {
    expect(validateUserContact(valid({ phone })).phone).toBe(stored);
  });

  it('lista los obligatorios vacíos con el mensaje de la HU', () => {
    const error = rejection({ firstName: ' ', lastName: '', email: undefined, phone: '' });

    expect(error.message).toBe('Complete los campos obligatorios');
    expect(error.statusCode).toBe(400);
    expect(error.code).toBe('USER_MISSING_FIELDS');
    expect(error.errors).toEqual(['firstName', 'lastName', 'email', 'phone']);
  });

  it('trata como vacío un valor que no es texto', () => {
    expect(rejection(valid({ firstName: 123 })).errors).toEqual(['firstName']);
  });

  it.each([['carlos@'], ['carlos'], [`${'a'.repeat(250)}@correo.com`]])('rechaza el correo %s con "Formato no válido"', (email) => {
    const error = rejection(valid({ email }));

    expect(error.message).toBe(USER_CONTACT_MESSAGES.invalidFormat);
    expect(error.code).toBe('USER_INVALID_EMAIL');
    expect(error.errors).toEqual(['email']);
  });

  it.each([
    ['0991'],
    ['099111111'], // 9 dígitos (CP-213)
    ['09922222221'], // 11 dígitos (CP-213)
    ['992222222'], // nacional sin el 0 inicial
    ['09922a2222'],
    ['593992222222'], // internacional sin "+"
    ['+0593992222222'],
    ['+1234567'], // menos de 8 dígitos
    ['+1234567890123456'], // más de 15 dígitos
    ['0992222222 ext. 12'], // no se admiten extensiones
    ['0992222222x12'],
  ])('rechaza el teléfono %s con "Formato no válido"', (phone) => {
    const error = rejection(valid({ phone }));

    expect(error.message).toBe('Formato no válido');
    expect(error.code).toBe('USER_INVALID_PHONE');
    expect(error.errors).toEqual(['phone']);
  });

  it.each([['firstName'], ['lastName']] as const)('acepta %s de 2 y de 100 caracteres (CP-213)', (field) => {
    expect(validateUserContact(valid({ [field]: 'Al' }))[field]).toBe('Al');
    expect(validateUserContact(valid({ [field]: 'N'.repeat(100) }))[field]).toHaveLength(100);
  });

  it.each([
    ['firstName', 'A'],
    ['firstName', 'C'.repeat(101)],
    ['lastName', 'A'],
    ['lastName', 'P'.repeat(101)],
  ] as const)('rechaza solo %s con %j y "Formato no válido" (CP-213)', (field, value) => {
    const error = rejection(valid({ [field]: value }));

    expect(error.message).toBe('Formato no válido');
    expect(error.statusCode).toBe(400);
    expect(error.code).toBe('USER_INVALID_NAME');
    expect(error.errors).toEqual([field]);
  });

  it('cuenta el largo del nombre sin los espacios de los extremos', () => {
    expect(rejection(valid({ firstName: '  A  ' })).errors).toEqual(['firstName']);
  });
});
