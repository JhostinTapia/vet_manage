import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ClinicServicesPage } from './clinic-services-page';

let permissions = new Set<string>();
vi.mock('../../auth/auth-context', () => ({ useAuth: () => ({ hasPermission: (key: string) => permissions.has(key) }) }));

const renderPage = () => render(<MemoryRouter><ClinicServicesPage /></MemoryRouter>);

describe('ClinicServicesPage - botón Nuevo servicio', () => {
  it('el administrador o gerente ve "Nuevo servicio" que lleva al formulario', () => {
    permissions = new Set(['services:read', 'services:manage']);
    renderPage();
    expect(screen.getByRole('link', { name: 'Nuevo servicio' })).toHaveAttribute('href', '/appointments/clinic-services/new');
  });

  it('la recepcionista (solo services:read) no ve el botón', () => {
    permissions = new Set(['services:read']);
    renderPage();
    expect(screen.queryByRole('link', { name: 'Nuevo servicio' })).not.toBeInTheDocument();
  });
});
