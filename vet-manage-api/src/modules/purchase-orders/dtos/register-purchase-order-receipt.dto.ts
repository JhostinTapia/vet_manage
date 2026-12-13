import { Allow } from 'class-validator';

// Los campos se aceptan tal como llegan y se validan en validatePurchaseOrderReceiptInput,
// que indica qué dato de qué producto debe corregirse (HU-28, escenario 5).
export class RegisterPurchaseOrderReceiptDto {
  // Lista de { purchaseOrderItemId, quantity, batchCode, expirationDate }.
  @Allow()
  items?: unknown;
}
