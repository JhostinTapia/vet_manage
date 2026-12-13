import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../infrastructure/api/http-client';
import { AuthContext, type AuthContextValue } from '../../auth/auth-context';
import { purchaseOrdersApi } from '../services/purchase-orders-api';
import type { PurchaseOrder } from '../types';
import { PurchaseOrderDetailPage } from './purchase-order-detail-page';

vi.mock('../services/purchase-orders-api', () => ({
  purchaseOrdersApi: { list: vi.fn(), get: vi.fn(), create: vi.fn(), registerReceipt: vi.fn(), listReceipts: vi.fn() },
}));

const order: PurchaseOrder = {
  id: 'order-1', number: 1, code: 'OC-000001', orderDate: '2026-11-26T15:00:00.000Z', status: 'PENDING', total: '137.30',
  supplier: { id: 's-1', businessName: 'Distribuidora Vet', ruc: '0012345678001' },
  items: [
    { id: 'i-1', product: { id: 'p-1', code: 'PR-001', name: 'Alimento para perro' }, quantity: 10, receivedQuantity: 0, pendingQuantity: 10, unitPrice: '12.50', subtotal: '125.00' },
    { id: 'i-2', product: { id: 'p-2', code: 'PR-002', name: 'Shampoo' }, quantity: 3, receivedQuantity: 1, pendingQuantity: 2, unitPrice: '4.10', subtotal: '12.30' },
  ],
};

const auth: AuthContextValue = {
  status: 'authenticated',
  session: null,
  login: vi.fn(),
  logout: vi.fn(),
  hasPermission: () => true,
};

const renderDetail = () => render(
  <AuthContext.Provider value={auth}>
    <MemoryRouter initialEntries={['/inventory/purchase-orders/order-1']}>
      <Routes><Route path="/inventory/purchase-orders/:id" element={<PurchaseOrderDetailPage />} /></Routes>
    </MemoryRouter>
  </AuthContext.Provider>,
);

describe('PurchaseOrderDetailPage (HU-27/HU-28)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(purchaseOrdersApi.listReceipts).mockResolvedValue([]);
  });

  it('escenario 3: muestra número, fecha, proveedor, productos, cantidades, precios, total y estado', async () => {
    vi.mocked(purchaseOrdersApi.get).mockResolvedValue(order);
    renderDetail();

    expect(await screen.findByRole('heading', { name: 'Orden de compra OC-000001' })).toBeInTheDocument();
    expect(purchaseOrdersApi.get).toHaveBeenCalledWith('order-1');
    expect(screen.getByText('Distribuidora Vet')).toBeInTheDocument();
    expect(screen.getByText(/2026/)).toBeInTheDocument();
    expect(screen.getAllByText('Pendiente').length).toBeGreaterThan(0);
    expect(screen.getByText('Alimento para perro')).toBeInTheDocument();
    expect(screen.getByText('Shampoo')).toBeInTheDocument();
    expect(screen.getAllByText('10').length).toBeGreaterThan(0);
    expect(screen.getByText(/12,50/)).toBeInTheDocument();
    expect(screen.getByText(/137,30/)).toBeInTheDocument();
  });

  it('HU-28: muestra lo recibido, lo pendiente y el historial de recepciones', async () => {
    vi.mocked(purchaseOrdersApi.get).mockResolvedValue({
      ...order,
      status: 'PARTIALLY_RECEIVED',
      items: [order.items[0], order.items[1]],
    });
    vi.mocked(purchaseOrdersApi.listReceipts).mockResolvedValue([{
      id: 'receipt-1',
      receivedAt: '2026-11-27T10:00:00.000Z',
      user: { id: 'u-1', firstName: 'Elena', lastName: 'Bodega' },
      items: [{
        id: 'ri-1',
        quantity: 1,
        product: { id: 'p-2', code: 'PR-002', name: 'Shampoo' },
        batch: { id: 'b-1', code: 'L-2026-001', expirationDate: '2027-06-30' },
      }],
    }]);
    renderDetail();

    expect(await screen.findByRole('heading', { name: 'Orden de compra OC-000001' })).toBeInTheDocument();
    expect(await screen.findByText(/lote L-2026-001/)).toBeInTheDocument();
    expect(screen.getByText(/Elena Bodega/)).toBeInTheDocument();
    expect(screen.getAllByText('Parcialmente recibida').length).toBeGreaterThan(0);
  });

  it('informa cuando la orden no existe', async () => {
    vi.mocked(purchaseOrdersApi.get).mockRejectedValue(new ApiError('Orden de compra no encontrada', 404));
    renderDetail();

    expect(await screen.findByRole('alert')).toHaveTextContent('Orden de compra no encontrada');
  });
});
