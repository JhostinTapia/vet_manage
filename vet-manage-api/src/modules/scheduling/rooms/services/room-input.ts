// Reglas de los datos de un consultorio. Se validan aquí, y no con
// decoradores del DTO, para devolver el mensaje exacto de cada campo.

export const ROOM_NAME_MAX = 100;

export const ROOM_MESSAGES = {
  nameRequired: 'Ingrese el nombre del consultorio',
  nameTooLong: `El nombre no puede superar ${ROOM_NAME_MAX} caracteres`,
  branchRequired: 'Seleccione la sucursal',
  branchInvalid: 'La sucursal seleccionada no es válida',
  branchNotFound: 'La sucursal no existe',
  branchInactive: 'La sucursal está inactiva; solo se puede registrar un consultorio en una sucursal activa',
  duplicated: 'Ya existe un consultorio con ese nombre en esa sucursal',
  invalid: 'Revise los datos del consultorio',
} as const;

export type RoomInput = {
  sucursalId?: unknown;
  nombre?: unknown;
};

export type RoomField = 'sucursalId' | 'nombre';

export type ValidRoomInput = {
  sucursalId: string;
  nombre: string;
};

export type RoomValidation =
  | { valid: true; value: ValidRoomInput; errors: Record<string, never> }
  | { valid: false; value: null; errors: Partial<Record<RoomField, string>> };

const text = (value: unknown) => (typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '');

// Identificador UUID tal como lo genera Prisma; evita enviar a la base un id mal formado.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type BranchIdValidation =
  | { valid: true; value: string }
  | { valid: false; error: string };

export function validateBranchId(value: unknown): BranchIdValidation {
  const sucursalId = text(value);
  if (!sucursalId) return { valid: false, error: ROOM_MESSAGES.branchRequired };
  if (!UUID.test(sucursalId)) return { valid: false, error: ROOM_MESSAGES.branchInvalid };
  return { valid: true, value: sucursalId };
}

export function validateRoomInput(input: RoomInput): RoomValidation {
  const errors: Partial<Record<RoomField, string>> = {};
  const branch = validateBranchId(input.sucursalId);
  const nombre = text(input.nombre);

  let sucursalId = '';
  if (branch.valid) sucursalId = branch.value;
  else errors.sucursalId = branch.error;

  if (!nombre) errors.nombre = ROOM_MESSAGES.nameRequired;
  else if (nombre.length > ROOM_NAME_MAX) errors.nombre = ROOM_MESSAGES.nameTooLong;

  if (Object.keys(errors).length > 0) return { valid: false, value: null, errors };
  return { valid: true, value: { sucursalId, nombre }, errors: {} };
}
