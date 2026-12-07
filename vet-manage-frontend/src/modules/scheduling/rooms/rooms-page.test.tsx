import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { RoomsPage } from './rooms-page';
import { roomsApi } from './rooms-api';

const LOJA = '11111111-1111-4111-8111-111111111111';
const VILCABAMBA = '22222222-2222-4222-8222-222222222222';

const permissions = new Set<string>();

vi.mock('../../auth/auth-context', () => ({
  useAuth: () => ({ hasPermission: (permission: string) => permissions.has(permission) }),
}));

vi.mock('./rooms-api', () => ({
  roomsApi: { listBranches: vi.fn(), listByBranch: vi.fn() },
}));

function renderPage() {
  return render(
    <MemoryRouter>
      <RoomsPage />
    </MemoryRouter>,
  );
}

describe('RoomsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    permissions.add('rooms:manage');
    vi.mocked(roomsApi.listBranches).mockResolvedValue([
      { id: LOJA, nombre: 'Loja', estado: true },
      { id: VILCABAMBA, nombre: 'Vilcabamba', estado: true },
    ]);
    vi.mocked(roomsApi.listByBranch).mockResolvedValue([]);
  });

  it('muestra el botón para registrar consultorios a quien puede gestionarlos', async () => {
    renderPage();

    expect(screen.getByRole('heading', { name: 'Consultorios y salas' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Registrar consultorio' })).toHaveAttribute('href', '/appointments/rooms/new');
    expect(await screen.findByRole('option', { name: 'Loja' })).toBeInTheDocument();
  });

  it('oculta el registro a quien solo puede consultar', async () => {
    permissions.delete('rooms:manage');
    renderPage();

    expect(screen.queryByRole('link', { name: 'Registrar consultorio' })).not.toBeInTheDocument();
    await screen.findByRole('option', { name: 'Loja' });
  });

  it('al seleccionar Loja muestra el nombre y el estado de sus consultorios', async () => {
    vi.mocked(roomsApi.listByBranch).mockResolvedValue([
      { id: 'room-1', sucursalId: LOJA, nombre: 'Consultorio 1', tipo: 'CONSULTORIO', estado: true },
      { id: 'room-2', sucursalId: LOJA, nombre: 'Consultorio 2', tipo: 'CONSULTORIO', estado: false },
    ]);
    renderPage();

    await screen.findByRole('option', { name: 'Loja' });
    await userEvent.selectOptions(screen.getByLabelText('Sucursal'), LOJA);

    expect(roomsApi.listByBranch).toHaveBeenCalledWith(LOJA);
    expect(await screen.findByText('Consultorio 1')).toBeInTheDocument();
    expect(screen.getByText('Consultorio 2')).toBeInTheDocument();
    expect(screen.getByText('Activo')).toBeInTheDocument();
    expect(screen.getByText('Inactivo')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Editar Consultorio 1' }))
      .toHaveAttribute('href', `/appointments/rooms/room-1/edit`);
  });

  it('quien solo puede consultar no ve la acción de editar', async () => {
    permissions.delete('rooms:manage');
    vi.mocked(roomsApi.listByBranch).mockResolvedValue([
      { id: 'room-1', sucursalId: LOJA, nombre: 'Consultorio 1', tipo: 'CONSULTORIO', estado: true },
    ]);
    renderPage();

    await screen.findByRole('option', { name: 'Loja' });
    await userEvent.selectOptions(screen.getByLabelText('Sucursal'), LOJA);

    expect(await screen.findByText('Consultorio 1')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Editar Consultorio 1' })).not.toBeInTheDocument();
  });

  it('indica cuando la sucursal seleccionada no tiene consultorios registrados', async () => {
    renderPage();

    await screen.findByRole('option', { name: 'Vilcabamba' });
    await userEvent.selectOptions(screen.getByLabelText('Sucursal'), VILCABAMBA);

    expect(roomsApi.listByBranch).toHaveBeenCalledWith(VILCABAMBA);
    expect(await screen.findByText('La sucursal no tiene consultorios registrados')).toBeInTheDocument();
  });

  it('pide seleccionar una sucursal antes de mostrar el listado', async () => {
    renderPage();

    expect(await screen.findByText('Selecciona una sucursal para ver sus consultorios')).toBeInTheDocument();
    expect(roomsApi.listByBranch).not.toHaveBeenCalled();
  });
});
