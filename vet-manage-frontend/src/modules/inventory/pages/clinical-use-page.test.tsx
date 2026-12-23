import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../../../common/components/toast';
import { ApiError } from '../../../infrastructure/api/http-client';
import { inventoryApi } from '../services/inventory-api';
import type { AvailableClinicalSupply, ClinicalAct, ClinicalSuppliesResult, UsedClinicalSupply } from '../types';
import { ClinicalUsePage } from './clinical-use-page';

vi.mock('../services/inventory-api', () => ({
  inventoryApi: {
    listClinicalActs: vi.fn(),
    listAvailableClinicalSupplies: vi.fn(),
    listUsedClinicalSupplies: vi.fn(),
    registerClinicalSupplies: vi.fn(),
  },
}));

const consultation: ClinicalAct = {
  id: 'cita-1',
  number: 7,
  date: '2026-12-08T15:00:00.000Z',
  patientName: 'Luna',
  veterinarianName: 'Valentina Ruiz',
  kind: 'CONSULTATION',
  procedureName: null,
  appointmentType: 'CONSULTA',
};
const procedure: ClinicalAct = {
  id: 'cita-2',
  number: 9,
  date: '2026-12-08T15:30:00.000Z',
  patientName: 'Luna',
  veterinarianName: 'Valentina Ruiz',
  kind: 'PROCEDURE',
  procedureName: 'Sutura de herida',
  appointmentType: 'CIRUGIA',
};
const syringe: AvailableClinicalSupply = {
  id: 'product-1',
  code: 'PR-1',
  name: 'Jeringa 3 ml',
  description: 'Jeringa estéril',
  stock: 20,
};
const gauze: AvailableClinicalSupply = {
  id: 'product-2',
  code: 'PR-2',
  name: 'Gasa estéril',
  description: 'Gasa para curación',
  stock: 30,
};
const usedItems: UsedClinicalSupply[] = [
  {
    id: 'm-1',
    productId: 'product-1',
    productName: 'Jeringa 3 ml',
    description: 'Jeringa estéril',
    quantity: 2,
    occurredAt: '2026-12-08T16:00:00.000Z',
    userName: 'Valentina Ruiz',
    batchCode: 'L-001',
  },
  {
    id: 'm-2',
    productId: 'product-2',
    productName: 'Gasa estéril',
    description: 'Gasa para curación',
    quantity: 4,
    occurredAt: '2026-12-08T16:00:00.000Z',
    userName: 'Valentina Ruiz',
    batchCode: 'L-002',
  },
];
const result: ClinicalSuppliesResult = {
  items: usedItems,
  products: [
    { id: 'product-1', stock: 18 },
    { id: 'product-2', stock: 26 },
  ],
};

const renderPage = () =>
  render(
    <MemoryRouter>
      <ToastProvider>
        <ClinicalUsePage />
      </ToastProvider>
    </MemoryRouter>,
  );

describe('ClinicalUsePage (HU-43)', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(inventoryApi.listClinicalActs).mockResolvedValue([consultation, procedure]);
    vi.mocked(inventoryApi.listAvailableClinicalSupplies).mockResolvedValue([syringe, gauze]);
    vi.mocked(inventoryApi.listUsedClinicalSupplies).mockResolvedValue([]);
    vi.mocked(inventoryApi.registerClinicalSupplies).mockResolvedValue(result);
  });

  it('guarda varios insumos a la vez y los muestra con nombre, cantidad y descripción', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.selectOptions(await screen.findByRole('combobox', { name: 'Atención o procedimiento' }), 'cita-1');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Insumo 1' }), 'product-1');
    await user.clear(screen.getByRole('textbox', { name: 'Cantidad 1' }));
    await user.type(screen.getByRole('textbox', { name: 'Cantidad 1' }), '2');
    await user.click(screen.getByRole('button', { name: 'Añadir otro insumo' }));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Insumo 2' }), 'product-2');
    await user.clear(screen.getByRole('textbox', { name: 'Cantidad 2' }));
    await user.type(screen.getByRole('textbox', { name: 'Cantidad 2' }), '4');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(inventoryApi.registerClinicalSupplies).toHaveBeenCalledExactlyOnceWith({
      appointmentId: 'cita-1',
      items: [
        { productId: 'product-1', quantity: 2 },
        { productId: 'product-2', quantity: 4 },
      ],
    });
    const table = await screen.findByRole('table');
    expect(within(table).getByText('Jeringa 3 ml')).toBeInTheDocument();
    expect(within(table).getByText('Gasa estéril')).toBeInTheDocument();
    expect(within(table).getByText('Jeringa estéril')).toBeInTheDocument();
    expect(within(table).getByText('Gasa para curación')).toBeInTheDocument();
    expect(within(table).getByText('2')).toBeInTheDocument();
    expect(within(table).getByText('4')).toBeInTheDocument();
  });

  it('permite seleccionar el procedimiento y limita la lista a los actos en curso', async () => {
    renderPage();
    const select = await screen.findByRole('combobox', {
      name: 'Atención o procedimiento',
    });
    expect(within(select).getByRole('option', { name: /Sutura de herida.*Luna/ })).toBeInTheDocument();
    await userEvent.selectOptions(select, 'cita-2');
    expect(inventoryApi.listUsedClinicalSupplies).toHaveBeenCalledWith('cita-2');
  });

  it.each(['0', '-1', '2.5', 'abc'])('rechaza la cantidad %s sin enviarla', async (quantity) => {
    const user = userEvent.setup();
    renderPage();
    await user.selectOptions(
      await screen.findByRole('combobox', {
        name: 'Atención o procedimiento',
      }),
      'cita-1',
    );
    await user.selectOptions(screen.getByRole('combobox', { name: 'Insumo 1' }), 'product-1');
    await user.clear(screen.getByRole('textbox', { name: 'Cantidad 1' }));
    await user.type(screen.getByRole('textbox', { name: 'Cantidad 1' }), quantity);
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(screen.getByText('Ingrese una cantidad mayor a cero')).toBeInTheDocument();
    expect(inventoryApi.registerClinicalSupplies).not.toHaveBeenCalled();
  });

  it('no permite seleccionar productos ausentes de la farmacia', async () => {
    vi.mocked(inventoryApi.listAvailableClinicalSupplies).mockResolvedValue([]);
    renderPage();
    expect(await screen.findByText('El insumo no se encuentra disponible en la farmacia')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Guardar' })).toBeDisabled();
  });

  it('muestra errores del servidor sin borrar los datos ingresados', async () => {
    vi.mocked(inventoryApi.registerClinicalSupplies).mockRejectedValue(new ApiError('El insumo no se encuentra disponible en la farmacia', 409));
    const user = userEvent.setup();
    renderPage();
    await user.selectOptions(await screen.findByRole('combobox', { name: 'Atención o procedimiento' }), 'cita-1');
    await user.selectOptions(screen.getByRole('combobox', { name: 'Insumo 1' }), 'product-1');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByText('El insumo no se encuentra disponible en la farmacia')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Insumo 1' })).toHaveValue('product-1');
  });

  it('informa si no hay atenciones en curso o no se pueden cargar los datos', async () => {
    vi.mocked(inventoryApi.listClinicalActs).mockRejectedValueOnce(new Error('fallo')).mockResolvedValueOnce([]);
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Reintentar' }));
    expect(await screen.findByText('No hay atenciones ni procedimientos en curso.')).toBeInTheDocument();
  });
});
