import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BranchesPage } from './branches-page';
import { schedulingApi } from '../services/scheduling-api';

vi.mock('../services/scheduling-api', () => ({
  schedulingApi: { listBranches: vi.fn(), listManagedBranches: vi.fn(), getManagedBranch: vi.fn() },
}));

describe('BranchesPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('E1 muestra nombre y estado de sucursales activas e inactivas', async () => {
    vi.mocked(schedulingApi.listManagedBranches).mockResolvedValue([
      { id: 'b-1', nombre: 'Sucursal Centro', direccion: 'Centro', estado: true },
      { id: 'b-2', nombre: 'Sucursal Norte', direccion: 'Norte', estado: false },
    ]);

    render(<MemoryRouter><BranchesPage /></MemoryRouter>);

    expect(await screen.findByText('Sucursal Centro')).toBeInTheDocument();
    expect(screen.getByText('Sucursal Norte')).toBeInTheDocument();
    expect(screen.getByText('Activa')).toBeInTheDocument();
    expect(screen.getByText('Inactiva')).toBeInTheDocument();
  });
});
