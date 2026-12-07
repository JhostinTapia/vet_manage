import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastContext } from '../../../common/components/toast-context';
import { ApiError } from '../../../infrastructure/api/http-client';
import { BranchRegisterPage } from './branch-register-page';
import { BranchesPage } from './branches-page';
import { schedulingApi } from '../services/scheduling-api';

vi.mock('../services/scheduling-api', () => ({
  schedulingApi: { listBranches: vi.fn(), listManagedBranches: vi.fn(), registerBranch: vi.fn() },
}));

const showToast = vi.fn();

function renderPage() {
  return render(
    <ToastContext.Provider value={{ showToast, dismissToast: vi.fn(), confirm: vi.fn(async () => true) }}>
      <MemoryRouter initialEntries={['/appointments/branches/new']}>
        <Routes>
          <Route path="/appointments/branches" element={<BranchesPage />} />
          <Route path="/appointments/branches/new" element={<BranchRegisterPage />} />
        </Routes>
      </MemoryRouter>
    </ToastContext.Provider>,
  );
}

async function fillAndSubmit(nombre: string, direccion: string) {
  if (nombre) await userEvent.type(screen.getByLabelText(/nombre/i), nombre);
  if (direccion) fireEvent.change(screen.getByLabelText(/dirección/i), { target: { value: direccion } });
  await userEvent.click(screen.getByRole('button', { name: 'Registrar sucursal' }));
}

describe('BranchRegisterPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('E1 registra la sucursal activa y vuelve al listado, donde aparece', async () => {
    vi.mocked(schedulingApi.registerBranch).mockResolvedValue({
      id: 'b-1', nombre: 'Sucursal Sur', direccion: 'Av. Central 123', estado: true,
    });
    vi.mocked(schedulingApi.listManagedBranches).mockResolvedValue([
      { id: 'b-1', nombre: 'Sucursal Sur', direccion: 'Av. Central 123', estado: true },
    ]);
    renderPage();

    await fillAndSubmit('Sucursal Sur', 'Av. Central 123');

    expect(schedulingApi.registerBranch).toHaveBeenCalledWith({ nombre: 'Sucursal Sur', direccion: 'Av. Central 123' });
    expect(showToast).toHaveBeenCalledWith('Sucursal registrada correctamente', 'success');
    expect(await screen.findByText('Sucursal Sur')).toBeInTheDocument();
    expect(screen.getByText('Activa')).toBeInTheDocument();
  });

  it('E2 muestra el mensaje propuesto si la dirección está vacía y no registra', async () => {
    renderPage();

    await fillAndSubmit('Sucursal Sur', '');

    expect(screen.getByText('La dirección es obligatoria')).toBeInTheDocument();
    expect(schedulingApi.registerBranch).not.toHaveBeenCalled();
  });

  it('rechaza el nombre vacío propuesto sin enviar la solicitud', async () => {
    renderPage();

    await fillAndSubmit('', 'Av. Central 123');

    expect(screen.getByText('El nombre es obligatorio')).toBeInTheDocument();
    expect(schedulingApi.registerBranch).not.toHaveBeenCalled();
  });

  it('muestra el nombre duplicado propuesto debajo del campo', async () => {
    vi.mocked(schedulingApi.registerBranch).mockRejectedValue(
      new ApiError('Ya existe una sucursal con ese nombre', 409, { errors: ['Ya existe una sucursal con ese nombre'] }),
    );
    renderPage();

    await fillAndSubmit('Sucursal Sur', 'Av. Central 123');

    expect(await screen.findByText('Ya existe una sucursal con ese nombre')).toBeInTheDocument();
    expect(screen.getByLabelText(/nombre/i)).toHaveAttribute('aria-invalid', 'true');
    expect(showToast).not.toHaveBeenCalled();
  });
});
