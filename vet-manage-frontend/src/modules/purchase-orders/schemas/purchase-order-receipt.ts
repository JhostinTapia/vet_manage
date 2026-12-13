import { ApiError } from '../../../infrastructure/api/http-client';
import type { PurchaseOrderReceiptInput } from '../types';

// Mismos límites y mensajes que la API en POST /purchase-orders/:id/receipts (HU-28).
export const BATCH_CODE_MAX = 50;

export const RECEIPT_MESSAGES = {
  itemsRequired: 'Debe registrar al menos un producto recibido',
  quantityRequired: 'Debe ingresar la cantidad recibida',
  quantityInvalid: 'La cantidad recibida debe ser un número entero mayor que cero',
  exceedsPending: (pending: number) =>
    `La cantidad recibida supera lo pendiente (${pending === 1 ? 'queda 1 unidad' : `quedan ${pending} unidades`} por recibir)`,
  batchCodeRequired: 'Debe ingresar el código del lote',
  batchCodeTooLong: `El código del lote no puede exceder los ${BATCH_CODE_MAX} caracteres`,
  expirationRequired: 'Debe ingresar la fecha de caducidad',
  expirationInvalid: 'La fecha de caducidad no es válida',
} as const;

export type PurchaseOrderReceiptLineDraft = {
  key: string;
  purchaseOrderItemId: string;
  pendingQuantity: number;
  quantity: string;
  batchCode: string;
  expirationDate: string;
};

export type PurchaseOrderReceiptDraft = { lines: PurchaseOrderReceiptLineDraft[] };
export type ReceiptLineErrors = Partial<Record<'quantity' | 'batchCode' | 'expirationDate', string>>;
export type ReceiptErrors = { items?: string; lines: Record<string, ReceiptLineErrors> };

const INTEGER_PATTERN = /^\d+$/;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isRealDate(value: string) {
  const match = DATE_PATTERN.exec(value);
  if (!match) return false;
  const [, year, month, day] = match.map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function hasReceiptErrors(errors: ReceiptErrors) {
  return Boolean(errors.items || Object.keys(errors.lines).length > 0);
}

// Solo se validan y envían las líneas con cantidad escrita; una línea vacía
// significa que ese producto no se recibió en esta recepción.
export function validateReceiptDraft(draft: PurchaseOrderReceiptDraft): ReceiptErrors {
  const errors: ReceiptErrors = { lines: {} };
  let included = 0;

  for (const line of draft.lines) {
    const quantity = line.quantity.trim();
    if (!quantity) continue;
    included += 1;

    const lineErrors: ReceiptLineErrors = {};
    if (!INTEGER_PATTERN.test(quantity) || Number(quantity) <= 0) {
      lineErrors.quantity = RECEIPT_MESSAGES.quantityInvalid;
    } else if (Number(quantity) > line.pendingQuantity) {
      lineErrors.quantity = RECEIPT_MESSAGES.exceedsPending(line.pendingQuantity);
    }

    const code = line.batchCode.trim();
    if (!code) lineErrors.batchCode = RECEIPT_MESSAGES.batchCodeRequired;
    else if (code.length > BATCH_CODE_MAX) lineErrors.batchCode = RECEIPT_MESSAGES.batchCodeTooLong;

    const expirationDate = line.expirationDate.trim();
    if (!expirationDate) lineErrors.expirationDate = RECEIPT_MESSAGES.expirationRequired;
    else if (!isRealDate(expirationDate)) lineErrors.expirationDate = RECEIPT_MESSAGES.expirationInvalid;

    if (Object.keys(lineErrors).length > 0) errors.lines[line.key] = lineErrors;
  }

  if (included === 0) errors.items = RECEIPT_MESSAGES.itemsRequired;
  return errors;
}

export function buildReceiptInput(draft: PurchaseOrderReceiptDraft): PurchaseOrderReceiptInput {
  return {
    items: draft.lines
      .filter((line) => line.quantity.trim() !== '')
      .map((line) => ({
        purchaseOrderItemId: line.purchaseOrderItemId,
        quantity: Number(line.quantity.trim()),
        batchCode: line.batchCode.trim(),
        expirationDate: line.expirationDate.trim(),
      })),
  };
}

// Ubica los errores «Producto N: …» de la API en la línea enviada N.
export function receiptApiErrors(cause: unknown, draft: PurchaseOrderReceiptDraft): ReceiptErrors {
  const errors: ReceiptErrors = { lines: {} };
  if (!(cause instanceof ApiError)) return errors;

  const included = draft.lines.filter((line) => line.quantity.trim() !== '');
  const messages = cause.errors.length > 0 ? cause.errors : [cause.message];
  for (const message of messages) {
    const match = /^Producto (\d+): (.+)$/.exec(message);
    if (!match) {
      if (message.toLowerCase().includes('al menos un producto')) errors.items = message;
      continue;
    }
    const line = included[Number(match[1]) - 1];
    if (!line) continue;
    const text = match[2].charAt(0).toUpperCase() + match[2].slice(1);
    const field = text.toLowerCase().includes('cantidad')
      ? 'quantity'
      : text.toLowerCase().includes('lote')
        ? 'batchCode'
        : 'expirationDate';
    errors.lines[line.key] = { ...errors.lines[line.key], [field]: text };
  }
  return errors;
}

export function formatReceiptDate(iso: string): string {
  return new Intl.DateTimeFormat('es-EC', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso));
}

export function formatDateOnly(iso: string): string {
  return new Intl.DateTimeFormat('es-EC', { dateStyle: 'medium' }).format(new Date(`${iso.slice(0, 10)}T00:00:00`));
}

export function formatReceivedQuantity(value: number): string {
  return `${value} ${value === 1 ? 'unidad' : 'unidades'}`;
}
