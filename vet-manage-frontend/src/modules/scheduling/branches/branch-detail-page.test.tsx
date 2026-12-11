import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BranchDetailPage } from './branch-detail-page';
import { schedulingApi } from '../services/scheduling-api';

vi.mock('../services/scheduling-api', () => ({
  schedulingApi: { listBranches: vi.fn(), listManagedBranches: vi.fn(), getManagedBranch: vi.fn() },
}));

describe('BranchDetailPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('E2 muestra nombre, dirección y estado de la ficha', async () => {
    vi.mocked(schedulingApi.getManagedBranch).mockResolvedValue({
      id: 'b-1', nombre: 'Sucursal Centro', direccion: 'Calle Bolívar, Loja', estado: true,
    });

    render(
      <MemoryRouter initialEntries={['/appointments/branches/b-1']}>
        <Routes><Route path="/appointments/branches/:id" element={<BranchDetailPage />} /></Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Sucursal Centro')).toBeInTheDocument();
    expect(screen.getByText('Calle Bolívar, Loja')).toBeInTheDocument();
    expect(screen.getByText('Activa')).toBeInTheDocument();
    expect(schedulingApi.getManagedBranch).toHaveBeenCalledWith('b-1');
  });
});
