import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastContext } from '../../../common/components/toast-context';
import { BranchesPage } from './branches-page';
import { schedulingApi } from '../services/scheduling-api';

vi.mock('../services/scheduling-api', () => ({
  schedulingApi: {
    listBranches: vi.fn(),
    listManagedBranches: vi.fn(),
    getManagedBranch: vi.fn(),
    deactivateBranch: vi.fn(),
  },
}));

const showToast = vi.fn();
const confirm = vi.fn(async () => true);

function renderPage() {
  return render(
    <ToastContext.Provider value={{ showToast, dismissToast: vi.fn(), confirm }}>
      <MemoryRouter><BranchesPage /></MemoryRouter>
    </ToastContext.Provider>,
  );
}

describe('BranchesPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('muestra sucursales activas e inactivas', async () => {
    vi.mocked(schedulingApi.listManagedBranches).mockResolvedValue([
      { id: 'b-1', nombre: 'Sucursal Centro', direccion: 'Centro', estado: true },
      { id: 'b-2', nombre: 'Sucursal Norte', direccion: 'Norte', estado: false },
    ]);

    renderPage();

    expect(await screen.findByText('Sucursal Centro')).toBeInTheDocument();
    expect(screen.getByText('Sucursal Norte')).toBeInTheDocument();
    expect(screen.getByText('Activa')).toBeInTheDocument();
    expect(screen.getByText('Inactiva')).toBeInTheDocument();
  });

  it('confirma la baja, conserva la sucursal en listado y la muestra inactiva', async () => {
    vi.mocked(confirm).mockResolvedValue(true);
    vi.mocked(schedulingApi.listManagedBranches)
      .mockResolvedValueOnce([{ id: 'b-1', nombre: 'Sucursal Centro', direccion: 'Loja', estado: true }])
      .mockResolvedValueOnce([{ id: 'b-1', nombre: 'Sucursal Centro', direccion: 'Loja', estado: false }]);
    vi.mocked(schedulingApi.deactivateBranch).mockResolvedValue({
      id: 'b-1', nombre: 'Sucursal Centro', direccion: 'Loja', estado: false,
    });
    renderPage();

    await userEvent.click(await screen.findByRole('button', { name: 'Dar de baja' }));

    expect(confirm).toHaveBeenCalledWith(
      '¿Confirma dar de baja la sucursal "Sucursal Centro"? Las citas existentes se conservarán.',
      'Dar de baja',
      'danger',
    );
    expect(schedulingApi.deactivateBranch).toHaveBeenCalledWith('b-1');
    expect(await screen.findByText('Inactiva')).toBeInTheDocument();
    expect(screen.getByText('Sucursal Centro')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Dar de baja' })).not.toBeInTheDocument();
  });

  it('cancelar la confirmación no cambia la disponibilidad', async () => {
    vi.mocked(confirm).mockResolvedValue(false);
    vi.mocked(schedulingApi.listManagedBranches).mockResolvedValue([
      { id: 'b-1', nombre: 'Sucursal Centro', direccion: 'Loja', estado: true },
    ]);
    renderPage();

    await userEvent.click(await screen.findByRole('button', { name: 'Dar de baja' }));

    expect(schedulingApi.deactivateBranch).not.toHaveBeenCalled();
    expect(screen.getByText('Activa')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Dar de baja' })).toBeInTheDocument();
  });
});
