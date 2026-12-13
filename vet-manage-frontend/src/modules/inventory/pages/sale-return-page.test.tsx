import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../../../common/components/toast';
import { ApiError } from '../../../infrastructure/api/http-client';
import { AuthContext } from '../../auth/auth-context';
import { RequirePermission } from '../../auth/components/require-permission';
import { inventoryApi } from '../services/inventory-api';
import type { ReturnableSaleItem, Sale } from '../types';
import { SaleReturnPage } from './sale-return-page';

vi.mock('../services/inventory-api', () => ({ inventoryApi: {
  listSales: vi.fn(), getReturnableItems: vi.fn(), registerSaleReturn: vi.fn(),
} }));

const saleId = 'c60c8fcb-9b05-4819-b41e-7867e48fcaac';
const line: ReturnableSaleItem = {
  saleDetailId: '7ee274fa-5448-42f6-bec1-dea0bd4890df', productId: 'collar', productName: 'Collar para perro',
  batchId: 'lote-1', batchCode: 'L-001', soldQuantity: 5, returnedQuantity: 0, remainingQuantity: 5,
};
const sale: Sale = {
  id: saleId, total: '50', createdAt: '2026-12-02T12:00:00Z', cashier: 'Cajero',
  items: [{ id: line.saleDetailId, productId: line.productId, productName: line.productName,
    quantity: 5, batchCode: line.batchCode, unitPrice: '10', subtotal: '50' }],
};
const permission = 'inventory:register-sale-return';
const reason = 'Producto no utilizado';

function openPage(query = '?saleId=' + saleId, permissions = [permission, 'inventory:read']) {
  render(<MemoryRouter initialEntries={['/inventory/sale-returns/new' + query]}>
    <AuthContext.Provider value={{ status: 'authenticated', session: null, login: vi.fn(), logout: vi.fn(),
      hasPermission: key => permissions.includes(key) }}>
      <ToastProvider><RequirePermission permission={permission}><SaleReturnPage /></RequirePermission></ToastProvider>
    </AuthContext.Provider>
  </MemoryRouter>);
  return userEvent.setup();
}

async function fill(user: ReturnType<typeof userEvent.setup>, quantity = '2') {
  await user.type(await screen.findByLabelText(/^Unidades a devolver/), quantity);
  await user.selectOptions(screen.getByLabelText(/^Estado del accesorio/), 'Apto para venta');
  await user.type(screen.getByLabelText(/^Motivo de la devolución/), reason);
  await user.click(screen.getByRole('button', { name: 'Registrar devolución' }));
}

async function confirmReturn(user: ReturnType<typeof userEvent.setup>) {
  await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Confirmar devolución' }));
}

describe('HU-18a · Devoluciones de accesorios', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(inventoryApi.listSales).mockResolvedValue([sale]);
    vi.mocked(inventoryApi.getReturnableItems).mockResolvedValue({ saleId, items: [line] });
    vi.mocked(inventoryApi.registerSaleReturn).mockImplementation(async draft => ({
      ...draft, id: 'devolucion-1', remainingQuantity: line.soldQuantity - draft.quantity,
    }));
  });

  it('elige la venta, confirma una parcial y luego devuelve todo el saldo con otra clave', async () => {
    const user = openPage('');
    await screen.findByRole('option', { name: /Collar para perro/ });
    await user.selectOptions(screen.getByLabelText('Venta de origen'), saleId);
    await fill(user);
    expect(within(await screen.findByRole('alertdialog')).getByText(/2 de 5 unidades.*L-001/)).toBeInTheDocument();
    expect(inventoryApi.registerSaleReturn).not.toHaveBeenCalled();
    await confirmReturn(user);
    await screen.findByText('Devolución registrada correctamente');
    expect(screen.getByRole('option', { name: /3 pendientes/ })).toBeInTheDocument();
    const calls = vi.mocked(inventoryApi.registerSaleReturn).mock.calls;
    expect(calls[0]).toEqual([{ saleId, saleDetailId: line.saleDetailId, quantity: 2, reason, condition: 'Apto para venta' }, expect.any(String)]);
    vi.mocked(inventoryApi.registerSaleReturn).mockImplementationOnce(async draft => ({ ...draft, id: 'devolucion-2', remainingQuantity: 0 }));
    await fill(user, '3');
    await confirmReturn(user);
    await screen.findByText('No existen unidades pendientes de devolución');
    expect(screen.queryByRole('button', { name: 'Registrar devolución' })).not.toBeInTheDocument();
    expect(calls).toHaveLength(2);
    expect(calls[1][1]).not.toBe(calls[0][1]);
  });

  it('cancelar la confirmación conserva los campos y las cinco unidades', async () => {
    const user = openPage();
    await fill(user);
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'No' }));
    expect(screen.getByLabelText('Unidades a devolver')).toHaveValue('2');
    expect(screen.getByRole('option', { name: /5 pendientes/ })).toBeInTheDocument();
    expect(inventoryApi.registerSaleReturn).not.toHaveBeenCalled();
  });

  it('distingue dos lotes del mismo producto e identifica los campos pendientes', async () => {
    const other = { ...line, saleDetailId: 'segunda-linea', batchCode: 'L-002', batchId: 'lote-2', returnedQuantity: 3, remainingQuantity: 2 };
    vi.mocked(inventoryApi.getReturnableItems).mockResolvedValue({ saleId, items: [line, other] });
    const user = openPage();
    await user.click(await screen.findByRole('button', { name: 'Registrar devolución' }));
    expect(screen.getByText('Debe seleccionar el producto y el lote de la venta')).toBeInTheDocument();
    expect(screen.getByText('Debe indicar el motivo de la devolución')).toBeInTheDocument();
    expect(screen.getByText('Debe seleccionar el estado del producto')).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Producto y lote'), other.saleDetailId);
    await fill(user, '3');
    expect(await screen.findByText('La cantidad supera las unidades pendientes de devolución')).toBeInTheDocument();
    expect(inventoryApi.registerSaleReturn).not.toHaveBeenCalled();
  });

  it.each(['0', '-2', '1.5', 'abc'])('rechaza cantidad %s antes de confirmar', async quantity => {
    const user = openPage();
    await fill(user, quantity);
    expect(screen.getByText('La cantidad debe ser un número entero mayor que cero')).toBeInTheDocument();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(inventoryApi.registerSaleReturn).not.toHaveBeenCalled();
  });

  it('una venta pendiente muestra el rechazo de la API', async () => {
    vi.mocked(inventoryApi.getReturnableItems).mockRejectedValue(new ApiError('Debe seleccionar una venta confirmada', 400));
    openPage();
    expect(await screen.findByRole('alert')).toHaveTextContent('Debe seleccionar una venta confirmada');
    expect(screen.queryByRole('button', { name: 'Registrar devolución' })).not.toBeInTheDocument();
  });

  it('una venta sin accesorios queda sin líneas para confirmar', async () => {
    vi.mocked(inventoryApi.getReturnableItems).mockResolvedValue({ saleId, items: [] });
    openPage();
    expect(await screen.findByText('Solo se permiten devoluciones de productos de la categoría Accesorios.')).toBeInTheDocument();
    expect(screen.queryByLabelText('Unidades a devolver')).not.toBeInTheDocument();
  });

  it('actualiza el saldo si otro bodeguero devolvió unidades antes de la confirmación', async () => {
    const msg = 'La cantidad supera las unidades pendientes de devolución';
    vi.mocked(inventoryApi.registerSaleReturn).mockRejectedValueOnce(new ApiError(msg, 409));
    vi.mocked(inventoryApi.getReturnableItems)
      .mockResolvedValueOnce({ saleId, items: [line] })
      .mockResolvedValueOnce({ saleId, items: [{ ...line, returnedQuantity: 4, remainingQuantity: 1 }] });
    const user = openPage();
    await fill(user);
    await confirmReturn(user);
    await screen.findByRole('option', { name: /1 pendiente$/ });
    expect(screen.getByRole('alert')).toHaveTextContent(msg);
    expect(screen.getByLabelText('Unidades a devolver')).toHaveValue('2');
    expect(inventoryApi.registerSaleReturn).toHaveBeenCalledTimes(1);
  });

  it('reintenta con los mismos datos y la misma clave tras perder la respuesta', async () => {
    vi.mocked(inventoryApi.registerSaleReturn).mockRejectedValueOnce(new TypeError('fetch'));
    const user = openPage();
    await fill(user);
    await confirmReturn(user);
    const retry = await screen.findByRole('button', { name: 'Reintentar devolución' });
    expect(screen.getByLabelText('Motivo de la devolución')).toBeDisabled();
    await user.click(retry);
    await screen.findByText('Devolución registrada correctamente');
    const calls = vi.mocked(inventoryApi.registerSaleReturn).mock.calls;
    expect(calls).toHaveLength(2);
    expect(calls[1]).toEqual(calls[0]);
  });

  it('permite consultar una venta por ID con solo el permiso de devoluciones', async () => {
    const user = openPage('', [permission]);
    await user.click(screen.getByRole('button', { name: 'Consultar venta' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Debe seleccionar una venta confirmada');
    await user.type(screen.getByLabelText('ID completo de la venta'), saleId);
    await user.click(screen.getByRole('button', { name: 'Consultar venta' }));
    await screen.findByRole('option', { name: /L-001/ });
    expect(inventoryApi.listSales).not.toHaveBeenCalled();
    expect(inventoryApi.getReturnableItems).toHaveBeenCalledWith(saleId);
  });

  it('deniega el acceso directo sin el permiso de devolución', async () => {
    openPage('', ['inventory:read']);
    expect(await screen.findByRole('alert')).toHaveTextContent('No tiene permisos para realizar esta acción');
    expect(inventoryApi.getReturnableItems).not.toHaveBeenCalled();
  });
});
