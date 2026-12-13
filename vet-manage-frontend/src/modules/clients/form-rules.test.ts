import { describe, expect, it } from 'vitest';
import { ApiError } from '../../infrastructure/api/http-client';
import {
  ADDRESS_REQUIRED, buildClientInput, buildClientUpdateInput, describeApiError, formatPhone, INVALID_ADDRESS, INVALID_EMAIL,
  INVALID_IDENTIFICATION, INVALID_NAME, INVALID_PHONE, INVALID_RUC, isEmailLocked, isValidRuc, MAIL_FAILED, MISSING_FIELDS,
  registrationOutcome, sanitizePhone, sanitizePhoneCode, toEditForm, validateClientUpdate, validateRegistration,
} from './form-rules';
import type { Form } from './form-rules';

const valid: Form = {
  identificationType: 'CEDULA',
  identification: '1710034065',
  firstName: 'María',
  lastName: 'López',
  email: 'maria@clinica.com',
  phoneCountryCode: '+593',
  phone: '0991234567',
  address: 'Av. Amazonas 123',
};

describe('validateRegistration (HU-01)', () => {
  it('no reporta errores con los datos completos', () => {
    expect(validateRegistration(valid)).toEqual({ errors: {}, missing: false, message: null });
  });

  it('marca todos los obligatorios vacíos con el mensaje de la HU (escenario 3)', () => {
    const result = validateRegistration({
      ...valid, identification: ' ', firstName: ' ', lastName: '', email: '', phoneCountryCode: '', phone: '', address: '',
    });

    expect(result.missing).toBe(true);
    expect(result.message).toBe(MISSING_FIELDS);
    expect(Object.keys(result.errors)).toEqual(['identification', 'firstName', 'lastName', 'email', 'phoneCountryCode', 'phone', 'address']);
  });

  it('usa «La dirección es obligatoria» cuando solo falta la dirección (escenario 11)', () => {
    expect(validateRegistration({ ...valid, address: '  ' })).toEqual({
      errors: { address: ADDRESS_REQUIRED }, missing: false, message: ADDRESS_REQUIRED,
    });
  });

  it.each(['11045', '1104567890', '1710034065001'])('rechaza la cédula %s (escenario 5)', (identification) => {
    const result = validateRegistration({ ...valid, identification });

    expect(result.errors.identification).toBe(INVALID_IDENTIFICATION);
    expect(result.message).toBe(INVALID_IDENTIFICATION);
  });

  it('acepta un RUC válido (escenario 2)', () => {
    expect(validateRegistration({ ...valid, identificationType: 'RUC', identification: '1790011674001' }).errors).toEqual({});
  });

  it.each(['1710034065', '1710034065000', '1710034064001'])('rechaza el RUC %s (escenario 6)', (identification) => {
    expect(validateRegistration({ ...valid, identificationType: 'RUC', identification }).errors.identification).toBe(INVALID_RUC);
  });

  it('rechaza un correo inválido (escenario 10)', () => {
    expect(validateRegistration({ ...valid, email: 'ana@clinica' }).errors.email).toBe(INVALID_EMAIL);
  });

  it.each(['099123', '0991234567890', '12ab'])('rechaza el teléfono %s (escenario 9)', (phone) => {
    expect(validateRegistration({ ...valid, phone }).errors.phone).toBe(INVALID_PHONE);
  });

  it.each(['+', '+5933', '+0'])('rechaza el código de país %s (escenario 9)', (phoneCountryCode) => {
    expect(validateRegistration({ ...valid, phoneCountryCode }).errors).toEqual({ phoneCountryCode: INVALID_PHONE });
  });

  it.each([['+593', '0991234'], ['+1', '2025550123'], ['+57', '300123456789']])('acepta %s %s', (phoneCountryCode, phone) => {
    expect(validateRegistration({ ...valid, phoneCountryCode, phone }).errors).toEqual({});
  });

  it.each([[{ firstName: 'Al' }, 'firstName'], [{ lastName: 'Li' }, 'lastName'], [{ firstName: 'N'.repeat(101) }, 'firstName']])(
    'rechaza nombres fuera de 3 a 100 caracteres %j (CP-178)',
    (override, field) => {
      expect(validateRegistration({ ...valid, ...override }).errors).toEqual({ [field]: INVALID_NAME });
    },
  );

  it('rechaza una dirección que supera 255 caracteres y acepta una de 255', () => {
    expect(validateRegistration({ ...valid, address: 'a'.repeat(256) }).errors.address).toBe(INVALID_ADDRESS);
    expect(validateRegistration({ ...valid, address: 'a'.repeat(255) }).errors).toEqual({});
  });
});

describe('isValidRuc', () => {
  it.each(['1710034065001', '1760001550001', '1790011674001'])('acepta %s', (ruc) => expect(isValidRuc(ruc)).toBe(true));
  it.each(['171003406500', '1710034065000', '5010034065001', '1770011674001'])('rechaza %s', (ruc) => expect(isValidRuc(ruc)).toBe(false));
});

describe('buildClientInput', () => {
  it('recorta los datos y envía tipo, código de país, dirección y el rol cliente', () => {
    expect(buildClientInput({ ...valid, phone: ' 0991234567 ', address: ' Av. Amazonas 123 ' })).toEqual({
      identificationType: 'CEDULA',
      identification: '1710034065',
      firstName: 'María',
      lastName: 'López',
      email: 'maria@clinica.com',
      phoneCountryCode: '+593',
      phone: '0991234567',
      address: 'Av. Amazonas 123',
      roles: ['client'],
    });
  });
});

describe('describeApiError', () => {
  it('resalta la identificación o el correo duplicados', () => {
    const duplicated = new ApiError('Número de identificación ya registrado', 409, { code: 'CLIENT_IDENTIFICATION_TAKEN' });
    const taken = new ApiError('El correo ya se encuentra registrado', 409, { code: 'CLIENT_EMAIL_TAKEN' });

    expect(describeApiError(duplicated)).toEqual({ message: duplicated.message, errors: { identification: duplicated.message } });
    expect(describeApiError(taken).errors).toEqual({ email: taken.message });
  });

  it('muestra el mensaje de la API y resalta los campos que lista', () => {
    const phone = new ApiError(INVALID_PHONE, 400, { code: 'CLIENT_INVALID_PHONE', errors: ['phoneCountryCode', 'phone'] });
    const name = new ApiError(INVALID_NAME, 400, { code: 'CLIENT_INVALID_NAME', errors: ['lastName'] });

    expect(describeApiError(phone)).toEqual({ message: INVALID_PHONE, errors: { phoneCountryCode: INVALID_PHONE, phone: INVALID_PHONE } });
    expect(describeApiError(name).errors).toEqual({ lastName: INVALID_NAME });
  });

  it('ignora campos desconocidos', () => {
    const error = new ApiError(MISSING_FIELDS, 400, { code: 'CLIENT_MISSING_FIELDS', errors: ['email', 'phone', 'otro'] });

    expect(describeApiError(error).errors).toEqual({ email: MISSING_FIELDS, phone: MISSING_FIELDS });
  });

  it('informa de la falta de conexión ante un error desconocido', () => {
    expect(describeApiError(new TypeError('Failed to fetch'))).toEqual({
      message: 'No se pudo conectar con el servidor. Intente nuevamente.',
      errors: {},
    });
  });
});

describe('registrationOutcome', () => {
  it('muestra el mensaje exacto cuando se enviaron las credenciales', () => {
    expect(registrationOutcome({ existingPerson: false, passwordAssigned: true, credentialsSent: true })).toEqual({
      type: 'success',
      message: 'Cliente registrado exitosamente',
    });
  });

  it('advierte cuando no se pudo enviar el correo', () => {
    expect(registrationOutcome({ existingPerson: false, passwordAssigned: true, credentialsSent: false })).toEqual({
      type: 'warning',
      message: MAIL_FAILED,
    });
  });

  it('muestra el mismo mensaje al reutilizar una persona existente', () => {
    expect(registrationOutcome({ existingPerson: true, passwordAssigned: false, credentialsSent: false })).toEqual({
      type: 'success',
      message: 'Cliente registrado exitosamente',
    });
  });
});

describe('validateClientUpdate (HU-02)', () => {
  const edit = {
    firstName: 'Carlos', lastName: 'Pérez', email: 'cperez@correo.com', phoneCountryCode: '+593', phone: '0992222222', address: 'Calle 10',
  };

  it('no reporta errores con los datos completos', () => {
    expect(validateClientUpdate(edit)).toEqual({ errors: {}, missing: false, message: null });
  });

  it('marca los obligatorios vacíos', () => {
    const result = validateClientUpdate({ ...edit, firstName: ' ', phoneCountryCode: '', address: '' });

    expect(result.message).toBe(MISSING_FIELDS);
    expect(result.errors).toEqual({ firstName: MISSING_FIELDS, phoneCountryCode: MISSING_FIELDS, address: MISSING_FIELDS });
  });

  it.each([
    [{ email: 'carlos@' }, 'email', INVALID_EMAIL],
    [{ phone: '0991' }, 'phone', INVALID_PHONE],
    [{ firstName: 'Al' }, 'firstName', INVALID_NAME],
    [{ lastName: 'Li' }, 'lastName', INVALID_NAME],
    [{ address: ' ' }, 'address', ADDRESS_REQUIRED],
  ])('rechaza %j', (override, field, message) => {
    expect(validateClientUpdate({ ...edit, ...override })).toMatchObject({ errors: { [field]: message }, message });
  });
});

describe('buildClientUpdateInput, toEditForm y formatPhone', () => {
  it('recorta los datos y no incluye la identificación', () => {
    expect(buildClientUpdateInput({
      firstName: ' Carlos ', lastName: 'Pérez ', email: ' cperez@correo.com', phoneCountryCode: ' +57', phone: '0992222222 ', address: ' Calle 10 ',
    })).toEqual({
      firstName: 'Carlos', lastName: 'Pérez', email: 'cperez@correo.com', phoneCountryCode: '+57', phone: '0992222222', address: 'Calle 10',
    });
  });

  it('llena el formulario sin nulos y con +593 si el cliente no tiene código', () => {
    expect(toEditForm({ firstName: 'Carlos', lastName: 'Pérez', email: 'c@x.com', phoneCountryCode: null, phone: null, address: null }))
      .toEqual({ firstName: 'Carlos', lastName: 'Pérez', email: 'c@x.com', phoneCountryCode: '+593', phone: '', address: '' });
  });

  it('muestra el teléfono con su código de país (HU-06)', () => {
    expect(formatPhone({ phoneCountryCode: '+593', phone: '0991234567' })).toBe('+593 0991234567');
    expect(formatPhone({ phoneCountryCode: null, phone: '0991234567' })).toBe('0991234567');
    expect(formatPhone({ phoneCountryCode: '+593', phone: null })).toBe('—');
  });
});

describe('isEmailLocked', () => {
  it('bloquea el correo si la persona tiene un rol del personal', () => {
    expect(isEmailLocked({ roles: [{ name: 'client', displayName: 'Cliente' }, { name: 'manager', displayName: 'Gerente' }] })).toBe(true);
  });

  it('permite cambiar el correo de un cliente que solo es cliente', () => {
    expect(isEmailLocked({ roles: [{ name: 'client', displayName: 'Cliente' }] })).toBe(false);
  });
});

describe('describeApiError en la edición', () => {
  it('resalta el correo bloqueado del personal', () => {
    const locked = new ApiError('Solo el Administrador puede cambiarlo', 409, { code: 'CLIENT_EMAIL_LOCKED', errors: ['email'] });

    expect(describeApiError(locked)).toEqual({ message: locked.message, errors: { email: locked.message } });
  });

  it('muestra el mensaje de un cliente dado de baja sin resaltar campos', () => {
    const deactivated = new ApiError('No se puede actualizar un cliente dado de baja', 409, { code: 'CLIENT_DEACTIVATED' });

    expect(describeApiError(deactivated)).toEqual({ message: deactivated.message, errors: {} });
  });
});

describe('sanitizePhoneCode', () => {
  it.each([['593', '+593'], ['+5933', '+593'], ['+a1', '+1'], ['', '+']])('convierte %j en %j', (value, expected) => {
    expect(sanitizePhoneCode(value)).toBe(expected);
  });
});

describe('sanitizePhone', () => {
  it.each([
    ['09a9b1c', '0991'],
    ['099 222-2222', '0992222222'],
    ['+593992222222', '593992222222'],
    ['09922222229999', '09922222229999'],
    ['abc', ''],
  ])('convierte %j en %j', (value, expected) => {
    expect(sanitizePhone(value)).toBe(expected);
  });
});
