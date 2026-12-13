import { getJson, postJson } from '../../../infrastructure/api/http-client';
import type {
  PurchaseOrder,
  PurchaseOrderInput,
  PurchaseOrderListResponse,
  PurchaseOrderReceipt,
  PurchaseOrderReceiptInput,
} from '../types';

export const purchaseOrdersApi = {
  list(query: { page: number; pageSize: number }) {
    const params = new URLSearchParams({ page: String(query.page), pageSize: String(query.pageSize) });
    return getJson<PurchaseOrderListResponse>(`/purchase-orders?${params.toString()}`);
  },

  get(id: string) {
    return getJson<PurchaseOrder>(`/purchase-orders/${encodeURIComponent(id)}`);
  },

  create(input: PurchaseOrderInput) {
    return postJson<PurchaseOrder, PurchaseOrderInput>('/purchase-orders', input);
  },

  // HU-28: registra la recepción y devuelve la orden con su nuevo estado.
  registerReceipt(id: string, input: PurchaseOrderReceiptInput) {
    return postJson<PurchaseOrder, PurchaseOrderReceiptInput>(
      `/purchase-orders/${encodeURIComponent(id)}/receipts`,
      input,
    );
  },

  listReceipts(id: string) {
    return getJson<PurchaseOrderReceipt[]>(`/purchase-orders/${encodeURIComponent(id)}/receipts`);
  },
};
