import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthContext } from '../../auth/auth-context';
import type { AuthContextValue } from '../../auth/auth-context';
import { inventoryApi } from '../../inventory/services/inventory-api';
import { getJson } from '../../../infrastructure/api/http-client';
import { DashboardPage } from './dashboard-page';

vi.mock('../../../infrastructure/api/http-client', () => ({
  getJson: vi.fn(),
}));

vi.mock('../../inventory/services/inventory-api', () => ({
  inventoryApi: {
    listExpirationAlerts: vi.fn(),
    updateBatchExpiration: vi.fn(),
  },
}));

function authValue(canReadClinicalHistory: boolean): AuthContextValue {
  return {
    status: 'authenticated',
    session: null,
    login: vi.fn(async () => {
      throw new Error('not used');
    }),
    logout: vi.fn(async () => undefined),
    hasPermission: (permission) => permission === 'medical-history:read' && canReadClinicalHistory,
  };
}

describe('DashboardPage', () => {
  beforeEach(() => {
    vi.mocked(getJson).mockResolvedValue({ status: 'ok' });
    vi.mocked(inventoryApi.listExpirationAlerts).mockResolvedValue([]);
  });

  it('elimina el acceso a historial cuando se revoca medical-history:read', () => {
    const { rerender } = render(
      <AuthContext.Provider value={authValue(true)}>
        <DashboardPage />
      </AuthContext.Provider>,
    );

    expect(screen.getByRole('button', { name: /Buscar historial/ })).toBeInTheDocument();

    rerender(
      <AuthContext.Provider value={authValue(false)}>
        <DashboardPage />
      </AuthContext.Provider>,
    );

    expect(screen.queryByRole('button', { name: /Buscar historial/ })).not.toBeInTheDocument();
  });
});
