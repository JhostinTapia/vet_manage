import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastContext } from '../../../common/components/toast-context';
import { ApiError } from '../../../infrastructure/api/http-client';
import { BranchDetailPage } from './branch-detail-page';
import { BranchEditPage } from './branch-edit-page';
import { schedulingApi } from '../services/scheduling-api';

vi.mock('../services/scheduling-api', () => ({
  schedulingApi: {
    listBranches: vi.fn(),
    listManagedBranches: vi.fn(),
    getManagedBranch: vi.fn(),
    updateBranch: vi.fn(),
  },
}));

const showToast = vi.fn();

function renderPage() {
  return render(
    <ToastContext.Provider value={{ showToast, dismissToast: vi.fn(), confirm: vi.fn(async () => true) }}>
      <MemoryRouter initialEntries={['/appointments/branches/b-1/edit']}>
        <Routes>
          <Route path="/appointments/branches/:id/edit" element={<BranchEditPage />} />
          <Route path="/appointments/branches/:id" element={<BranchDetailPage />} />
        </Routes>
      </MemoryRouter>
    </ToastContext.Provider>,
  );
}

describe('BranchEditPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('E1 guarda la dirección y la ficha muestra el cambio conservando la sucursal', async () => {
    const original = { id: 'b-1', nombre: 'Sucursal Centro', direccion: 'Dirección anterior', estado: true };
    const updated = { ...original, direccion: 'Dirección actualizada' };
    vi.mocked(schedulingApi.getManagedBranch).mockResolvedValueOnce(original).mockResolvedValueOnce(updated);
    vi.mocked(schedulingApi.updateBranch).mockResolvedValue(updated);
    renderPage();

    fireEvent.change(await screen.findByLabelText(/dirección/i), { target: { value: updated.direccion } });
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(schedulingApi.updateBranch).toHaveBeenCalledWith('b-1', {
      nombre: 'Sucursal Centro',
      direccion: 'Dirección actualizada',
    });
    expect(showToast).toHaveBeenCalledWith('Sucursal modificada correctamente', 'success');
    expect(await screen.findByText('Dirección actualizada')).toBeInTheDocument();
    expect(screen.getByText('Sucursal Centro')).toBeInTheDocument();
  });

  it('E2 rechaza un nombre vacío y no modifica los datos', async () => {
    vi.mocked(schedulingApi.getManagedBranch).mockResolvedValue({
      id: 'b-1', nombre: 'Sucursal Centro', direccion: 'Dirección', estado: true,
    });
    renderPage();

    fireEvent.change(await screen.findByLabelText(/nombre/i), { target: { value: ' ' } });
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(screen.getByText('El nombre es obligatorio')).toBeInTheDocument();
    expect(schedulingApi.updateBranch).not.toHaveBeenCalled();
  });

  it('muestra la dirección vacía propuesta y no modifica', async () => {
    vi.mocked(schedulingApi.getManagedBranch).mockResolvedValue({
      id: 'b-1', nombre: 'Sucursal Centro', direccion: 'Dirección', estado: true,
    });
    renderPage();

    fireEvent.change(await screen.findByLabelText(/dirección/i), { target: { value: '' } });
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(screen.getByText('La dirección es obligatoria')).toBeInTheDocument();
    expect(schedulingApi.updateBranch).not.toHaveBeenCalled();
  });

  it('muestra nombre duplicado propuesto y conserva la ficha', async () => {
    vi.mocked(schedulingApi.getManagedBranch).mockResolvedValue({
      id: 'b-1', nombre: 'Sucursal Centro', direccion: 'Dirección', estado: true,
    });
    vi.mocked(schedulingApi.updateBranch).mockRejectedValue(
      new ApiError('Ya existe una sucursal con ese nombre', 409, { errors: ['Ya existe una sucursal con ese nombre'] }),
    );
    renderPage();

    fireEvent.change(await screen.findByLabelText(/nombre/i), { target: { value: 'Sucursal Norte' } });
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(await screen.findByText('Ya existe una sucursal con ese nombre')).toBeInTheDocument();
    expect(screen.getByLabelText(/nombre/i)).toHaveAttribute('aria-invalid', 'true');
  });
});
