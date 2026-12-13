export type PurchaseOrderStatusValue = 'PENDING' | 'PARTIALLY_RECEIVED' | 'RECEIVED';

export class PurchaseOrderSupplierDto {
  id!: string;
  businessName!: string;
  ruc!: string;
}

export class PurchaseOrderItemResponseDto {
  id!: string;
  product!: { id: string; code: string; name: string };
  quantity!: number;
  receivedQuantity!: number;
  pendingQuantity!: number;
  unitPrice!: string;
  subtotal!: string;
}

export class PurchaseOrderReceiptItemResponseDto {
  id!: string;
  quantity!: number;
  product!: { id: string; code: string; name: string };
  batch!: { id: string; code: string; expirationDate: string };
}

export class PurchaseOrderReceiptResponseDto {
  id!: string;
  receivedAt!: string;
  user!: { id: string; firstName: string; lastName: string };
  items!: PurchaseOrderReceiptItemResponseDto[];
}

export class PurchaseOrderResponseDto {
  id!: string;
  number!: number;
  code!: string;
  orderDate!: string;
  status!: PurchaseOrderStatusValue;
  total!: string;
  supplier!: PurchaseOrderSupplierDto;
  items!: PurchaseOrderItemResponseDto[];
}

export class PurchaseOrderSummaryDto {
  id!: string;
  number!: number;
  code!: string;
  orderDate!: string;
  status!: PurchaseOrderStatusValue;
  total!: string;
  supplier!: PurchaseOrderSupplierDto;
  itemsCount!: number;
}

export class PurchaseOrderListResponseDto {
  items!: PurchaseOrderSummaryDto[];
  page!: number;
  pageSize!: number;
  total!: number;
  totalPages!: number;
}
