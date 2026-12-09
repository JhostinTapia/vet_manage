import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastContext } from '../../../common/components/toast-context';
import { RoomsPage } from './rooms-page';
import { roomsApi } from './rooms-api';

const LOJA = '11111111-1111-4111-8111-111111111111';
const VILCABAMBA = '22222222-2222-4222-8222-222222222222';

const permissions = new Set<string>();
const showToast = vi.fn();
const confirm = vi.fn(async () => true);

vi.mock('../../auth/auth-context', () => ({
  useAuth: () => ({ hasPermission: (permission: string) => permissions.has(permission) }),
}));

vi.mock('./rooms-api', () => ({
  roomsApi: { listBranches: vi.fn(), listByBranch: vi.fn(), deactivate: vi.fn() },
}));

function renderPage() {
  return render(
    <ToastContext.Provider value={{ showToast, dismissToast: vi.fn(), confirm }}>
      <MemoryRouter>
        <RoomsPage />
      </MemoryRouter>
    </ToastContext.Provider>,
  );
}

async function selectBranch(id: string, name: string) {
  await screen.findByRole('option', { name });
  await userEvent.selectOptions(screen.getByLabelText('Sucursal'), id);
}

describe('RoomsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    permissions.add('rooms:manage');
    confirm.mockResolvedValue(true);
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

    await selectBranch(LOJA, 'Loja');

    expect(roomsApi.listByBranch).toHaveBeenCalledWith(LOJA);
    expect(await screen.findByText('Consultorio 1')).toBeInTheDocument();
    expect(screen.getByText('Consultorio 2')).toBeInTheDocument();
    expect(screen.getByText('Activo')).toBeInTheDocument();
    expect(screen.getByText('Inactivo')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Editar Consultorio 1' }))
      .toHaveAttribute('href', `/appointments/rooms/room-1/edit`);
  });

  it('quien solo puede consultar no ve las acciones de gestionar', async () => {
    permissions.delete('rooms:manage');
    vi.mocked(roomsApi.listByBranch).mockResolvedValue([
      { id: 'room-1', sucursalId: LOJA, nombre: 'Consultorio 1', tipo: 'CONSULTORIO', estado: true },
    ]);
    renderPage();

    await selectBranch(LOJA, 'Loja');

    expect(await screen.findByText('Consultorio 1')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Editar Consultorio 1' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Dar de baja' })).not.toBeInTheDocument();
  });

  it('Confirmar la baja: pide confirmación, da de baja y muestra el consultorio inactivo', async () => {
    vi.mocked(roomsApi.listByBranch).mockResolvedValue([
      { id: 'room-1', sucursalId: LOJA, nombre: 'Consultorio 1', tipo: 'CONSULTORIO', estado: true },
    ]);
    vi.mocked(roomsApi.deactivate).mockResolvedValue({
      id: 'room-1', sucursalId: LOJA, nombre: 'Consultorio 1', tipo: 'CONSULTORIO', estado: false,
    });
    renderPage();

    await selectBranch(LOJA, 'Loja');
    await screen.findByText('Consultorio 1');
    await userEvent.click(screen.getByRole('button', { name: 'Dar de baja' }));

    expect(confirm).toHaveBeenCalled();
    expect(roomsApi.deactivate).toHaveBeenCalledWith('room-1');
    expect(showToast).toHaveBeenCalledWith('Consultorio dado de baja correctamente', 'success');
    expect(await screen.findByText('Inactivo')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Dar de baja' })).not.toBeInTheDocument();
  });

  it('Cancelar la baja: el consultorio permanece activo y disponible', async () => {
    confirm.mockResolvedValue(false);
    vi.mocked(roomsApi.listByBranch).mockResolvedValue([
      { id: 'room-1', sucursalId: LOJA, nombre: 'Consultorio 1', tipo: 'CONSULTORIO', estado: true },
    ]);
    renderPage();

    await selectBranch(LOJA, 'Loja');
    await screen.findByText('Consultorio 1');
    await userEvent.click(screen.getByRole('button', { name: 'Dar de baja' }));

    expect(confirm).toHaveBeenCalled();
    expect(roomsApi.deactivate).not.toHaveBeenCalled();
    expect(showToast).not.toHaveBeenCalled();
    expect(screen.getByText('Activo')).toBeInTheDocument();
  });

  it('indica cuando la sucursal seleccionada no tiene consultorios registrados', async () => {
    renderPage();

    await selectBranch(VILCABAMBA, 'Vilcabamba');

    expect(roomsApi.listByBranch).toHaveBeenCalledWith(VILCABAMBA);
    expect(await screen.findByText('La sucursal no tiene consultorios registrados')).toBeInTheDocument();
  });

  it('pide seleccionar una sucursal antes de mostrar el listado', async () => {
    renderPage();

    expect(await screen.findByText('Selecciona una sucursal para ver sus consultorios')).toBeInTheDocument();
    expect(roomsApi.listByBranch).not.toHaveBeenCalled();
  });
});
