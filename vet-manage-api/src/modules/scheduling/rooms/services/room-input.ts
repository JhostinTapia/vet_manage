// Reglas de los datos de un consultorio. Se validan aquí, y no con
// decoradores del DTO, para devolver el mensaje exacto de cada campo.

export const ROOM_NAME_MAX = 100;

export const ROOM_MESSAGES = {
  nameRequired: 'Ingrese el nombre del consultorio',
  nameTooLong: `El nombre no puede superar ${ROOM_NAME_MAX} caracteres`,
  branchRequired: 'Seleccione la sucursal',
  branchInvalid: 'La sucursal seleccionada no es válida',
  branchNotFound: 'Sucursal no encontrada',
  branchInactive: 'No se pueden registrar consultorios en una sucursal inactiva',
  duplicated: 'El nombre del consultorio ya existe en esta sucursal',
  renameDuplicated: 'El nombre ya existe en la sucursal',
  roomRequired: 'El consultorio es obligatorio',
  roomInvalid: 'El consultorio seleccionado no es válido',
  roomNotFound: 'El consultorio no existe',
  alreadyInactive: 'El consultorio ya se encuentra dado de baja',
  editInactive: 'No se puede modificar un consultorio dado de baja',
  concurrentDeactivation: 'El consultorio ya fue dado de baja por otro usuario',
  invalid: 'Revise los datos del consultorio',
} as const;

export type RoomInput = {
  sucursalId?: unknown;
  nombre?: unknown;
};

export type RoomNameInput = {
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

export type IdValidation =
  | { valid: true; value: string }
  | { valid: false; error: string };

export function validateBranchId(value: unknown): IdValidation {
  const sucursalId = text(value);
  if (!sucursalId) return { valid: false, error: ROOM_MESSAGES.branchRequired };
  if (!UUID.test(sucursalId)) return { valid: false, error: ROOM_MESSAGES.branchInvalid };
  return { valid: true, value: sucursalId };
}

export function validateRoomId(value: unknown): IdValidation {
  const roomId = text(value);
  if (!roomId) return { valid: false, error: ROOM_MESSAGES.roomRequired };
  if (!UUID.test(roomId)) return { valid: false, error: ROOM_MESSAGES.roomInvalid };
  return { valid: true, value: roomId };
}

export type NameValidation =
  | { valid: true; value: string }
  | { valid: false; error: string };

export function validateRoomName(value: unknown): NameValidation {
  const nombre = text(value);
  if (!nombre) return { valid: false, error: ROOM_MESSAGES.nameRequired };
  if (nombre.length > ROOM_NAME_MAX) return { valid: false, error: ROOM_MESSAGES.nameTooLong };
  return { valid: true, value: nombre };
}

export function validateRoomInput(input: RoomInput): RoomValidation {
  const errors: Partial<Record<RoomField, string>> = {};
  const branch = validateBranchId(input.sucursalId);
  const name = validateRoomName(input.nombre);

  if (!branch.valid) errors.sucursalId = branch.error;
  if (!name.valid) errors.nombre = name.error;

  if (!branch.valid || !name.valid) return { valid: false, value: null, errors };
  return { valid: true, value: { sucursalId: branch.value, nombre: name.value }, errors: {} };
}
