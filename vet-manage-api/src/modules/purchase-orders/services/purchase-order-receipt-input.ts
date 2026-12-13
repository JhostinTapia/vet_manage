// HU-28: reglas de validación de una recepción de orden de compra. Se validan aquí,
// y no con decoradores del DTO, para indicar con un mensaje claro qué dato de qué
// producto debe corregirse.

export type PurchaseOrderReceiptItemInput = {
  purchaseOrderItemId?: unknown;
  quantity?: unknown;
  batchCode?: unknown;
  expirationDate?: unknown;
};

export type PurchaseOrderReceiptInput = {
  items?: unknown;
};

export type ValidPurchaseOrderReceiptLine = {
  purchaseOrderItemId: string;
  quantity: number;
  batchCode: string;
  expirationDate: Date;
};

export type ValidPurchaseOrderReceipt = {
  lines: ValidPurchaseOrderReceiptLine[];
};

export type PurchaseOrderReceiptValidation =
  | { valid: true; value: ValidPurchaseOrderReceipt; errors: [] }
  | { valid: false; value: null; errors: string[] };

export const PURCHASE_ORDER_RECEIPT_MAX_ITEMS = 100;
export const BATCH_CODE_MAX = 50;
// Límite de una columna INTEGER de PostgreSQL.
const MAX_QUANTITY = 2_147_483_647;
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const NUMBER_PATTERN = /^[-+]?(\d+\.?\d*|\.\d+)$/;

export const PURCHASE_ORDER_RECEIPT_MESSAGES = {
  itemsRequired: 'Debe registrar al menos un producto recibido',
  tooManyItems: `La recepción admite como máximo ${PURCHASE_ORDER_RECEIPT_MAX_ITEMS} productos`,
  invalid: 'Revisa los datos de la recepción',
  orderNotFound: 'Orden de compra no encontrada',
  alreadyReceived: 'La orden de compra ya fue recibida',
  orderNotReceivable: 'La orden de compra no admite recepciones en su estado actual',
  pendingChanged:
    'La cantidad pendiente cambió mientras se procesaba la recepción. Actualiza e inténtalo de nuevo.',
  productInactive: 'Producto inactivo: no se puede recibir',
  itemRequired: (line: number) => `Producto ${line}: debe seleccionar un producto de la orden`,
  itemDuplicated: (line: number) => `Producto ${line}: el producto ya fue agregado a la recepción`,
  itemNotInOrder: (line: number) => `Producto ${line}: el producto no pertenece a la orden`,
  quantityInvalid: (line: number) =>
    `Producto ${line}: la cantidad recibida debe ser un número entero mayor que cero`,
  quantityTooLarge: (line: number) =>
    `Producto ${line}: la cantidad recibida no puede superar ${MAX_QUANTITY.toLocaleString('es-EC')}`,
  exceedsPending: (line: number, pending: number) =>
    `Producto ${line}: la cantidad recibida supera lo pendiente (${
      pending === 1 ? 'queda 1 unidad' : `quedan ${pending} unidades`
    } por recibir)`,
  batchCodeRequired: (line: number) => `Producto ${line}: debe ingresar el código del lote`,
  batchCodeTooLong: (line: number) =>
    `Producto ${line}: el código del lote no puede exceder los ${BATCH_CODE_MAX} caracteres`,
  expirationRequired: (line: number) => `Producto ${line}: debe ingresar la fecha de caducidad`,
  expirationInvalid: (line: number) => `Producto ${line}: la fecha de caducidad no es válida`,
} as const;

const text = (value: unknown) =>
  typeof value === 'string' ? value.trim() : typeof value === 'number' ? String(value) : '';

function parseQuantity(value: unknown): number | null {
  const raw = text(value);
  if (!NUMBER_PATTERN.test(raw)) return null;
  const quantity = Number(raw);
  if (!Number.isInteger(quantity) || quantity <= 0 || quantity > MAX_QUANTITY) return null;
  return quantity;
}

function parseDate(value: string): Date | null {
  const match = DATE_PATTERN.exec(value);
  if (!match) return null;
  const [, year, month, day] = match.map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  // Rechaza fechas inexistentes como 2027-02-30.
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
    ? date
    : null;
}

export function validatePurchaseOrderReceiptInput(
  input: PurchaseOrderReceiptInput,
): PurchaseOrderReceiptValidation {
  const errors: string[] = [];
  const rawItems = Array.isArray(input.items) ? input.items : [];
  if (rawItems.length === 0) errors.push(PURCHASE_ORDER_RECEIPT_MESSAGES.itemsRequired);
  if (rawItems.length > PURCHASE_ORDER_RECEIPT_MAX_ITEMS) {
    errors.push(PURCHASE_ORDER_RECEIPT_MESSAGES.tooManyItems);
  }

  const lines: ValidPurchaseOrderReceiptLine[] = [];
  const seen = new Set<string>();
  rawItems.slice(0, PURCHASE_ORDER_RECEIPT_MAX_ITEMS).forEach((rawItem: unknown, index) => {
    const line = index + 1;
    const item = (rawItem && typeof rawItem === 'object' ? rawItem : {}) as PurchaseOrderReceiptItemInput;
    const purchaseOrderItemId = text(item.purchaseOrderItemId);
    const batchCode = text(item.batchCode);
    const expirationText = text(item.expirationDate);
    let lineValid = true;

    if (!purchaseOrderItemId || !UUID_PATTERN.test(purchaseOrderItemId)) {
      errors.push(PURCHASE_ORDER_RECEIPT_MESSAGES.itemRequired(line));
      lineValid = false;
    } else if (seen.has(purchaseOrderItemId.toLowerCase())) {
      errors.push(PURCHASE_ORDER_RECEIPT_MESSAGES.itemDuplicated(line));
      lineValid = false;
    } else {
      seen.add(purchaseOrderItemId.toLowerCase());
    }

    const quantity = parseQuantity(item.quantity);
    if (quantity === null) {
      const raw = text(item.quantity);
      errors.push(
        NUMBER_PATTERN.test(raw) && Number(raw) > MAX_QUANTITY
          ? PURCHASE_ORDER_RECEIPT_MESSAGES.quantityTooLarge(line)
          : PURCHASE_ORDER_RECEIPT_MESSAGES.quantityInvalid(line),
      );
      lineValid = false;
    }

    if (!batchCode) {
      errors.push(PURCHASE_ORDER_RECEIPT_MESSAGES.batchCodeRequired(line));
      lineValid = false;
    } else if (batchCode.length > BATCH_CODE_MAX) {
      errors.push(PURCHASE_ORDER_RECEIPT_MESSAGES.batchCodeTooLong(line));
      lineValid = false;
    }

    const expirationDate = expirationText ? parseDate(expirationText) : null;
    if (!expirationText) {
      errors.push(PURCHASE_ORDER_RECEIPT_MESSAGES.expirationRequired(line));
      lineValid = false;
    } else if (!expirationDate) {
      errors.push(PURCHASE_ORDER_RECEIPT_MESSAGES.expirationInvalid(line));
      lineValid = false;
    }

    if (lineValid && quantity !== null && expirationDate) {
      lines.push({ purchaseOrderItemId, quantity, batchCode, expirationDate });
    }
  });

  if (errors.length > 0) return { valid: false, value: null, errors };
  return { valid: true, value: { lines }, errors: [] };
}
