import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastContext } from '../../../common/components/toast-context';
import { ApiError } from '../../../infrastructure/api/http-client';
import { purchaseOrdersApi } from '../services/purchase-orders-api';
import type { PurchaseOrder } from '../types';
import { PurchaseOrderReceivePage } from './purchase-order-receive-page';

vi.mock('../services/purchase-orders-api', () => ({
  purchaseOrdersApi: { list: vi.fn(), get: vi.fn(), create: vi.fn(), registerReceipt: vi.fn(), listReceipts: vi.fn() },
}));

const order: PurchaseOrder = {
  id: 'order-1', number: 1, code: 'OC-000001', orderDate: '2026-11-26T15:00:00.000Z', status: 'PARTIALLY_RECEIVED', total: '137.30',
  supplier: { id: 's-1', businessName: 'Distribuidora Vet', ruc: '0012345678001' },
  items: [
    { id: 'i-1', product: { id: 'p-1', code: 'PR-001', name: 'Alimento para perro' }, quantity: 10, receivedQuantity: 6, pendingQuantity: 4, unitPrice: '12.50', subtotal: '125.00' },
  ],
};

const received: PurchaseOrder = { ...order, status: 'RECEIVED', items: [{ ...order.items[0], receivedQuantity: 10, pendingQuantity: 0 }] };

function renderPage() {
  const showToast = vi.fn();
  render(
    <ToastContext.Provider value={{ showToast, dismissToast: vi.fn(), confirm: vi.fn(async () => true) }}>
      <MemoryRouter initialEntries={['/inventory/purchase-orders/order-1/receive']}>
        <Routes>
          <Route path="/inventory/purchase-orders/:id/receive" element={<PurchaseOrderReceivePage />} />
          <Route path="/inventory/purchase-orders/:id" element={<h2>Detalle de la orden</h2>} />
        </Routes>
      </MemoryRouter>
    </ToastContext.Provider>,
  );
  return { showToast };
}

async function ready() {
  await screen.findByRole('heading', { name: 'Registrar recepción de OC-000001' });
}

describe('PurchaseOrderReceivePage (HU-28)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(purchaseOrdersApi.get).mockResolvedValue(order);
    vi.mocked(purchaseOrdersApi.registerReceipt).mockResolvedValue(received);
  });

  it('muestra lo pendiente y registra las cantidades con lote y caducidad', async () => {
    const { showToast } = renderPage();
    await ready();

    expect(screen.getByText(/pendiente 4 unidades/)).toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Cantidad recibida del producto 1'), '4');
    await userEvent.type(screen.getByLabelText('Código del lote del producto 1'), 'L-2026-001');
    fireEvent.change(screen.getByLabelText('Fecha de caducidad del producto 1'), { target: { value: '2027-06-30' } });
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar recepción' }));

    await waitFor(() => expect(purchaseOrdersApi.registerReceipt).toHaveBeenCalledWith('order-1', {
      items: [{ purchaseOrderItemId: 'i-1', quantity: 4, batchCode: 'L-2026-001', expirationDate: '2027-06-30' }],
    }));
    expect(await screen.findByRole('heading', { name: 'Detalle de la orden' })).toBeInTheDocument();
    expect(showToast).toHaveBeenCalledWith(expect.stringContaining('Recepción registrada'), 'success');
  });

  it('no confirma si la cantidad supera lo pendiente', async () => {
    renderPage();
    await ready();

    await userEvent.type(screen.getByLabelText('Cantidad recibida del producto 1'), '5');
    await userEvent.type(screen.getByLabelText('Código del lote del producto 1'), 'L-2026-001');
    fireEvent.change(screen.getByLabelText('Fecha de caducidad del producto 1'), { target: { value: '2027-06-30' } });
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar recepción' }));

    expect(await screen.findByText(/quedan 4 unidades por recibir/)).toBeInTheDocument();
    expect(purchaseOrdersApi.registerReceipt).not.toHaveBeenCalled();
  });

  it('no confirma si falta el lote o la fecha de caducidad', async () => {
    renderPage();
    await ready();

    await userEvent.type(screen.getByLabelText('Cantidad recibida del producto 1'), '2');
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar recepción' }));

    expect(await screen.findByText('Debe ingresar el código del lote')).toBeInTheDocument();
    expect(screen.getByText('Debe ingresar la fecha de caducidad')).toBeInTheDocument();
    expect(purchaseOrdersApi.registerReceipt).not.toHaveBeenCalled();
  });

  it('no permite recepcionar una orden ya recibida', async () => {
    vi.mocked(purchaseOrdersApi.get).mockResolvedValue(received);
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('La orden de compra ya fue recibida');
    expect(screen.queryByRole('button', { name: 'Confirmar recepción' })).not.toBeInTheDocument();
  });

  it('muestra el mensaje de la API si cambia lo pendiente', async () => {
    vi.mocked(purchaseOrdersApi.registerReceipt).mockRejectedValue(
      new ApiError('Producto 1: la cantidad recibida supera lo pendiente (quedan 2 unidades por recibir)', 400),
    );
    renderPage();
    await ready();

    await userEvent.type(screen.getByLabelText('Cantidad recibida del producto 1'), '3');
    await userEvent.type(screen.getByLabelText('Código del lote del producto 1'), 'L-2026-001');
    fireEvent.change(screen.getByLabelText('Fecha de caducidad del producto 1'), { target: { value: '2027-06-30' } });
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar recepción' }));

    expect((await screen.findAllByText(/supera lo pendiente/)).length).toBeGreaterThan(0);
    expect(screen.queryByRole('heading', { name: 'Detalle de la orden' })).not.toBeInTheDocument();
  });
});
