import { describe, expect, it } from 'vitest';
import {
  ROOM_MESSAGES as M,
  validateBranchId,
  validateRoomId,
  validateRoomInput,
  validateRoomName,
} from './room-input.js';

const SUCURSAL = '11111111-1111-4111-8111-111111111111';
const valid = { sucursalId: SUCURSAL, nombre: 'Consultorio 3' };

describe('validateRoomInput', () => {
  it('acepta una sucursal y un nombre válidos', () => {
    expect(validateRoomInput(valid)).toEqual({ valid: true, value: valid, errors: {} });
  });

  it('quita espacios sobrantes del nombre y de la sucursal', () => {
    const result = validateRoomInput({ sucursalId: `  ${SUCURSAL} `, nombre: '  Consultorio   3 ' });
    expect(result.value).toEqual({ sucursalId: SUCURSAL, nombre: 'Consultorio 3' });
  });

  it.each(['', '   ', undefined, 12])('pide la sucursal cuando es %j', (sucursalId) => {
    expect(validateRoomInput({ ...valid, sucursalId }).errors).toEqual({ sucursalId: M.branchRequired });
  });

  it('rechaza una sucursal que no es un UUID', () => {
    expect(validateRoomInput({ ...valid, sucursalId: 'sucursal-centro' }).errors).toEqual({ sucursalId: M.branchInvalid });
  });

  it.each(['', '   ', undefined])('pide el nombre cuando es %j', (nombre) => {
    expect(validateRoomInput({ ...valid, nombre }).errors).toEqual({ nombre: M.nameRequired });
  });

  it('acepta 100 caracteres de nombre y rechaza 101', () => {
    expect(validateRoomInput({ ...valid, nombre: 'a'.repeat(100) }).valid).toBe(true);
    expect(validateRoomInput({ ...valid, nombre: 'a'.repeat(101) }).errors).toEqual({ nombre: M.nameTooLong });
  });

  it('devuelve el error de cada campo vacío a la vez', () => {
    expect(validateRoomInput({}).errors).toEqual({ sucursalId: M.branchRequired, nombre: M.nameRequired });
  });
});

describe('validateBranchId', () => {
  it('acepta un UUID y quita espacios', () => {
    expect(validateBranchId(`  ${SUCURSAL} `)).toEqual({ valid: true, value: SUCURSAL });
  });

  it('pide la sucursal cuando está vacía', () => {
    expect(validateBranchId('')).toEqual({ valid: false, error: M.branchRequired });
  });

  it('rechaza un identificador que no es UUID', () => {
    expect(validateBranchId('loja')).toEqual({ valid: false, error: M.branchInvalid });
  });
});

describe('validateRoomId', () => {
  it('acepta un UUID y quita espacios', () => {
    const room = '33333333-3333-4333-8333-333333333333';
    expect(validateRoomId(`  ${room} `)).toEqual({ valid: true, value: room });
  });

  it('pide el consultorio cuando está vacío', () => {
    expect(validateRoomId('')).toEqual({ valid: false, error: M.roomRequired });
  });

  it('rechaza un identificador que no es UUID', () => {
    expect(validateRoomId('consultorio-1')).toEqual({ valid: false, error: M.roomInvalid });
  });
});

describe('validateRoomName', () => {
  it('acepta un nombre y normaliza espacios', () => {
    expect(validateRoomName('  Consultorio   General ')).toEqual({ valid: true, value: 'Consultorio General' });
  });

  it.each(['', '   ', undefined, 12])('pide el nombre cuando es %j', (nombre) => {
    expect(validateRoomName(nombre)).toEqual({ valid: false, error: M.nameRequired });
  });

  it('acepta 100 caracteres y rechaza 101', () => {
    expect(validateRoomName('a'.repeat(100))).toEqual({ valid: true, value: 'a'.repeat(100) });
    expect(validateRoomName('a'.repeat(101))).toEqual({ valid: false, error: M.nameTooLong });
  });
});
