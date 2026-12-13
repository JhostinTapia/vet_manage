// HU-27/HU-28: órdenes de compra a proveedores.
export type PurchaseOrderStatus = 'PENDING' | 'PARTIALLY_RECEIVED' | 'RECEIVED';

export const PURCHASE_ORDER_STATUS_LABELS: Record<PurchaseOrderStatus, string> = {
  PENDING: 'Pendiente',
  PARTIALLY_RECEIVED: 'Parcialmente recibida',
  RECEIVED: 'Recibida',
};

export type PurchaseOrderSupplier = { id: string; businessName: string; ruc: string };

export type PurchaseOrderItem = {
  id: string;
  product: { id: string; code: string; name: string };
  quantity: number;
  receivedQuantity: number;
  pendingQuantity: number;
  unitPrice: string;
  subtotal: string;
};

// HU-28: datos de lote y cantidad recibida por producto.
export type PurchaseOrderReceiptInput = {
  items: Array<{
    purchaseOrderItemId: string;
    quantity: number;
    batchCode: string;
    expirationDate: string;
  }>;
};

export type PurchaseOrderReceipt = {
  id: string;
  receivedAt: string;
  user: { id: string; firstName: string; lastName: string };
  items: Array<{
    id: string;
    quantity: number;
    product: { id: string; code: string; name: string };
    batch: { id: string; code: string; expirationDate: string };
  }>;
};

export type PurchaseOrder = {
  id: string;
  number: number;
  code: string;
  orderDate: string;
  status: PurchaseOrderStatus;
  total: string;
  supplier: PurchaseOrderSupplier;
  items: PurchaseOrderItem[];
};

export type PurchaseOrderSummary = Omit<PurchaseOrder, 'items'> & { itemsCount: number };

export type PurchaseOrderListResponse = {
  items: PurchaseOrderSummary[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export type PurchaseOrderInput = {
  supplierId: string;
  items: { productId: string; quantity: number; unitPrice: string }[];
};
