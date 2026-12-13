import { describe, expect, it } from 'vitest';
import { ApiException } from '../../../common/errors/api-exception.js';
import { CLIENT_MESSAGES, isValidRuc, validateClientIdentification } from '../../identity/services/client-rules.js';
import { validateClientContact, type ClientContactInput } from './client-contact-rules.js';

const valid = (overrides: ClientContactInput = {}): ClientContactInput => ({
  firstName: '  María ',
  lastName: 'López',
  email: '  MLopez@Correo.com ',
  phoneCountryCode: ' +593 ',
  phone: ' 0991234567 ',
  address: ' Av. Principal 123 ',
  ...overrides,
});

function rejection(run: () => unknown): ApiException {
  try {
    run();
  } catch (error) {
    if (error instanceof ApiException) return error;
    throw error;
  }
  throw new Error('Se esperaba un rechazo');
}

describe('validateClientContact (HU-01 y HU-02)', () => {
  it('normaliza espacios y pasa el correo a minúsculas', () => {
    expect(validateClientContact(valid())).toEqual({
      firstName: 'María',
      lastName: 'López',
      email: 'mlopez@correo.com',
      phoneCountryCode: '+593',
      phone: '0991234567',
      address: 'Av. Principal 123',
    });
  });

  it('lista todos los obligatorios vacíos con el mensaje de la HU', () => {
    const error = rejection(() => validateClientContact({ firstName: ' ', lastName: '', email: undefined, phoneCountryCode: '', phone: ' ', address: '' }));

    expect(error).toMatchObject({ statusCode: 400, message: CLIENT_MESSAGES.missing, code: 'CLIENT_MISSING_FIELDS' });
    expect(error.errors).toEqual(['firstName', 'lastName', 'email', 'phoneCountryCode', 'phone', 'address']);
  });

  it('trata como vacío un valor que no es texto', () => {
    expect(rejection(() => validateClientContact(valid({ firstName: 123 }))).errors).toEqual(['firstName']);
  });

  it.each([[''], ['   '], [undefined]])('exige la dirección con su propio mensaje cuando llega %j', (address) => {
    const error = rejection(() => validateClientContact(valid({ address })));

    expect(error).toMatchObject({ message: 'La dirección es obligatoria', code: 'CLIENT_ADDRESS_REQUIRED', errors: ['address'] });
  });

  it.each([['carlos@'], ['carlos'], ['usuario@dominio'], [`${'a'.repeat(250)}@correo.com`]])('rechaza el correo %s', (email) => {
    const error = rejection(() => validateClientContact(valid({ email })));

    expect(error).toMatchObject({ message: 'Por favor, ingrese un correo electrónico válido', code: 'CLIENT_INVALID_EMAIL', errors: ['email'] });
  });

  it.each([['0991234'], ['0991234567'], ['099123456789'], ['3001234567']])('acepta el teléfono de 7 a 12 dígitos %s', (phone) => {
    expect(validateClientContact(valid({ phone })).phone).toBe(phone);
  });

  it.each([['099123'], ['0991234567890'], ['099222222a'], ['099-222-2222'], ['+593991234567']])(
    'rechaza el teléfono %s',
    (phone) => {
      const error = rejection(() => validateClientContact(valid({ phone })));

      expect(error).toMatchObject({ message: 'Por favor, ingrese un teléfono de contacto válido', code: 'CLIENT_INVALID_PHONE', errors: ['phone'] });
    },
  );

  it.each([['+1'], ['+34'], ['+593']])('acepta el código de país %s', (phoneCountryCode) => {
    expect(validateClientContact(valid({ phoneCountryCode })).phoneCountryCode).toBe(phoneCountryCode);
  });

  it.each([['593'], ['+5933'], ['+0'], ['+5a'], ['++593']])('rechaza el código de país %s', (phoneCountryCode) => {
    const error = rejection(() => validateClientContact(valid({ phoneCountryCode })));

    expect(error).toMatchObject({ message: 'Por favor, ingrese un teléfono de contacto válido', errors: ['phoneCountryCode'] });
  });

  it('resalta el código de país y el teléfono cuando los dos son inválidos', () => {
    expect(rejection(() => validateClientContact(valid({ phoneCountryCode: '593', phone: '12' }))).errors).toEqual(['phoneCountryCode', 'phone']);
  });

  it.each([
    ['firstName', 'Al'],
    ['lastName', 'Li'],
    ['firstName', 'N'.repeat(101)],
    ['lastName', 'N'.repeat(101)],
  ] as const)('rechaza %s con %j (CP-178)', (field, value) => {
    const error = rejection(() => validateClientContact(valid({ [field]: value })));

    expect(error).toMatchObject({
      statusCode: 400,
      message: 'El primer nombre y el primer apellido deben tener entre 3 y 100 caracteres',
      code: 'CLIENT_INVALID_NAME',
      errors: [field],
    });
  });

  it('acepta nombre y apellido de 3 y de 100 caracteres', () => {
    expect(validateClientContact(valid({ firstName: 'Ana', lastName: 'Paz' }))).toMatchObject({ firstName: 'Ana', lastName: 'Paz' });
    expect(validateClientContact(valid({ firstName: 'N'.repeat(100), lastName: 'N'.repeat(100) })).firstName).toHaveLength(100);
  });

  it('rechaza una dirección de más de 255 caracteres', () => {
    const error = rejection(() => validateClientContact(valid({ address: 'x'.repeat(256) })));

    expect(error).toMatchObject({ message: 'Dirección no válida', code: 'CLIENT_INVALID_ADDRESS', errors: ['address'] });
  });
});

describe('validateClientIdentification (HU-01)', () => {
  it('acepta una cédula válida y un RUC válido', () => {
    expect(validateClientIdentification({ identificationType: 'cedula', identification: ' 1710034065 ' }))
      .toEqual({ identificationType: 'CEDULA', identification: '1710034065' });
    expect(validateClientIdentification({ identificationType: 'RUC', identification: '1710034065001' }))
      .toEqual({ identificationType: 'RUC', identification: '1710034065001' });
  });

  it('rechaza una cédula inválida con el mensaje de la HU', () => {
    const error = rejection(() => validateClientIdentification({ identificationType: 'CEDULA', identification: '1710034064' }));

    expect(error).toMatchObject({ message: 'Número de cédula no válido', code: 'CLIENT_INVALID_IDENTIFICATION' });
  });

  it('rechaza un RUC usado como cédula y una cédula usada como RUC', () => {
    expect(rejection(() => validateClientIdentification({ identificationType: 'CEDULA', identification: '1710034065001' })).message)
      .toBe('Número de cédula no válido');
    expect(rejection(() => validateClientIdentification({ identificationType: 'RUC', identification: '1710034065' })).message)
      .toBe('Número de RUC no válido');
  });
});

describe('isValidRuc', () => {
  it.each([
    ['1710034065001', 'persona natural'],
    ['1760001550001', 'entidad pública'],
    ['1790011674001', 'sociedad privada'],
  ])('acepta %s (%s)', (ruc) => {
    expect(isValidRuc(ruc)).toBe(true);
  });

  it.each([
    ['171003406500', 'menos de 13 dígitos'],
    ['17100340650011', 'más de 13 dígitos'],
    ['1710034065000', 'establecimiento 000'],
    ['1710034064001', 'cédula base inválida'],
    ['5010034065001', 'provincia inexistente'],
    ['1770011674001', 'tercer dígito 7'],
    ['17100340650a1', 'con letras'],
  ])('rechaza %s (%s)', (ruc) => {
    expect(isValidRuc(ruc)).toBe(false);
  });
});
