import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastContext } from '../../../common/components/toast-context';
import { ApiError } from '../../../infrastructure/api/http-client';
import { RoomRegisterPage } from './room-register-page';
import { roomsApi } from './rooms-api';

vi.mock('./rooms-api', () => ({
  roomsApi: { listActiveBranches: vi.fn(), register: vi.fn() },
}));

const SUCURSAL = '11111111-1111-4111-8111-111111111111';
const showToast = vi.fn();

function renderPage() {
  return render(
    <ToastContext.Provider value={{ showToast, dismissToast: vi.fn(), confirm: vi.fn(async () => true) }}>
      <MemoryRouter initialEntries={['/appointments/rooms/new']}>
        <Routes>
          <Route path="/appointments/rooms" element={<h1>Consultorios y salas</h1>} />
          <Route path="/appointments/rooms/new" element={<RoomRegisterPage />} />
        </Routes>
      </MemoryRouter>
    </ToastContext.Provider>,
  );
}

async function chooseBranchAndSubmit(nombre: string) {
  await screen.findByRole('option', { name: 'Sucursal Centro' });
  await userEvent.selectOptions(screen.getByLabelText(/sucursal/i), SUCURSAL);
  if (nombre) await userEvent.type(screen.getByLabelText(/nombre/i), nombre);
  await userEvent.click(screen.getByRole('button', { name: 'Registrar consultorio' }));
}

describe('RoomRegisterPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(roomsApi.listActiveBranches).mockResolvedValue([
      { id: SUCURSAL, nombre: 'Sucursal Centro', salas: [] },
    ]);
  });

  it('registra el consultorio activo y vuelve al listado, donde aparece el aviso', async () => {
    vi.mocked(roomsApi.register).mockResolvedValue({
      id: 'room-1', sucursalId: SUCURSAL, nombre: 'Consultorio 3', tipo: 'CONSULTORIO', estado: true,
    });
    renderPage();

    await chooseBranchAndSubmit('Consultorio 3');

    expect(roomsApi.register).toHaveBeenCalledWith({ sucursalId: SUCURSAL, nombre: 'Consultorio 3' });
    expect(showToast).toHaveBeenCalledWith('Consultorio registrado correctamente', 'success');
    expect(await screen.findByRole('heading', { name: 'Consultorios y salas' })).toBeInTheDocument();
  });

  it('no envía la solicitud si falta la sucursal o el nombre', async () => {
    renderPage();
    await screen.findByRole('option', { name: 'Sucursal Centro' });

    await userEvent.click(screen.getByRole('button', { name: 'Registrar consultorio' }));

    expect(screen.getByText('Seleccione la sucursal')).toBeInTheDocument();
    expect(screen.getByText('Ingrese el nombre del consultorio')).toBeInTheDocument();
    expect(roomsApi.register).not.toHaveBeenCalled();
  });

  it('muestra el nombre duplicado debajo del campo', async () => {
    vi.mocked(roomsApi.register).mockRejectedValue(
      new ApiError('Ya existe un consultorio con ese nombre en esa sucursal', 409, {
        errors: ['Ya existe un consultorio con ese nombre en esa sucursal'],
      }),
    );
    renderPage();

    await chooseBranchAndSubmit('Consultorio 1');

    expect(await screen.findByText('Ya existe un consultorio con ese nombre en esa sucursal')).toBeInTheDocument();
    expect(screen.getByLabelText(/nombre/i)).toHaveAttribute('aria-invalid', 'true');
    expect(showToast).not.toHaveBeenCalled();
  });

  it('muestra el rechazo de una sucursal inactiva debajo del selector', async () => {
    vi.mocked(roomsApi.register).mockRejectedValue(
      new ApiError('La sucursal está inactiva; solo se puede registrar un consultorio en una sucursal activa', 409, {
        errors: ['La sucursal está inactiva; solo se puede registrar un consultorio en una sucursal activa'],
      }),
    );
    renderPage();

    await chooseBranchAndSubmit('Consultorio 3');

    expect(await screen.findByText('La sucursal está inactiva; solo se puede registrar un consultorio en una sucursal activa'))
      .toBeInTheDocument();
    expect(screen.getByLabelText(/sucursal/i)).toHaveAttribute('aria-invalid', 'true');
  });

  it('sin sucursales activas deshabilita el registro y lo explica', async () => {
    vi.mocked(roomsApi.listActiveBranches).mockResolvedValue([]);
    renderPage();

    expect(await screen.findByRole('alert'))
      .toHaveTextContent('No hay sucursales activas. Registra o reactiva una sucursal antes de agregar consultorios.');
    expect(screen.getByRole('button', { name: 'Registrar consultorio' })).toBeDisabled();
  });
});
