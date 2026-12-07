export const BRANCH_NAME_MAX = 100;
export const BRANCH_ADDRESS_MAX = 255;

export const BRANCH_MESSAGES = {
  nameRequired: 'El nombre es obligatorio',
  addressRequired: 'La dirección es obligatoria',
  nameTooLong: `El nombre no puede superar ${BRANCH_NAME_MAX} caracteres`,
  addressTooLong: `La dirección no puede superar ${BRANCH_ADDRESS_MAX} caracteres`,
  duplicated: 'Ya existe una sucursal con ese nombre',
  invalid: 'Revise los datos de la sucursal',
} as const;

export type BranchInput = {
  nombre?: unknown;
  direccion?: unknown;
};

export type ValidBranchInput = {
  nombre: string;
  direccion: string;
};

export type BranchValidation =
  | { valid: true; value: ValidBranchInput; errors: Record<string, never> }
  | { valid: false; value: null; errors: Partial<Record<keyof ValidBranchInput, string>> };

const text = (value: unknown) =>
  typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';

export function validateBranchInput(input: BranchInput): BranchValidation {
  const errors: Partial<Record<keyof ValidBranchInput, string>> = {};
  const nombre = text(input.nombre);
  const direccion = text(input.direccion);

  if (!nombre) errors.nombre = BRANCH_MESSAGES.nameRequired;
  else if (nombre.length > BRANCH_NAME_MAX) errors.nombre = BRANCH_MESSAGES.nameTooLong;

  if (!direccion) errors.direccion = BRANCH_MESSAGES.addressRequired;
  else if (direccion.length > BRANCH_ADDRESS_MAX) errors.direccion = BRANCH_MESSAGES.addressTooLong;

  if (Object.keys(errors).length > 0) return { valid: false, value: null, errors };
  return { valid: true, value: { nombre, direccion }, errors: {} };
}
