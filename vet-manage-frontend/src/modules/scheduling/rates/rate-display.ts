import { ApiError } from '../../../infrastructure/api/http-client';
import type { Rate } from './rates-api';

export const INVALID_RATE_MESSAGE = 'Ingrese un importe mayor a cero con hasta dos decimales';
export const REQUIRED_RATE_MESSAGE = 'El campo tarifa es obligatorio';
export const FORBIDDEN_RATE_MESSAGE = 'No tiene permisos para esta acción';

export function rateError(cause: unknown, fallback: string) {
  if (cause instanceof ApiError && cause.status === 403) return FORBIDDEN_RATE_MESSAGE;
  return cause instanceof Error ? cause.message : fallback;
}

export function rateMoney(value: Rate['importe'] | null) {
  return value === null ? '—' : `USD ${Number(value).toFixed(2)}`;
}

