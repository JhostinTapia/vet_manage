import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { RoomsPage } from './rooms-page';

const permissions = new Set<string>();

vi.mock('../../auth/auth-context', () => ({
  useAuth: () => ({ hasPermission: (permission: string) => permissions.has(permission) }),
}));

function renderPage() {
  return render(
    <MemoryRouter>
      <RoomsPage />
    </MemoryRouter>,
  );
}

describe('RoomsPage', () => {
  it('muestra el botón para registrar consultorios a quien puede gestionarlos', () => {
    permissions.add('rooms:manage');
    renderPage();

    expect(screen.getByRole('heading', { name: 'Consultorios y salas' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Registrar consultorio' })).toHaveAttribute('href', '/appointments/rooms/new');
  });

  it('oculta el registro a quien solo puede consultar', () => {
    permissions.delete('rooms:manage');
    renderPage();

    expect(screen.queryByRole('link', { name: 'Registrar consultorio' })).not.toBeInTheDocument();
  });
});
