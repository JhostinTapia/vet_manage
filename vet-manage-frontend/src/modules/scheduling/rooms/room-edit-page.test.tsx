import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastContext } from '../../../common/components/toast-context';
import { ApiError } from '../../../infrastructure/api/http-client';
import { RoomEditPage } from './room-edit-page';
import { roomsApi } from './rooms-api';

vi.mock('./rooms-api', () => ({
  roomsApi: { getById: vi.fn(), listBranches: vi.fn(), update: vi.fn() },
}));

const ROOM = '33333333-3333-4333-8333-333333333333';
const SUCURSAL = '11111111-1111-4111-8111-111111111111';
const showToast = vi.fn();

const room = {
  id: ROOM,
  sucursalId: SUCURSAL,
  nombre: 'Consultorio 1',
  tipo: 'CONSULTORIO' as const,
  estado: true,
};

function renderPage() {
  return render(
    <ToastContext.Provider value={{ showToast, dismissToast: vi.fn(), confirm: vi.fn(async () => true) }}>
      <MemoryRouter initialEntries={[`/appointments/rooms/${ROOM}/edit`]}>
        <Routes>
          <Route path="/appointments/rooms" element={<h1>Consultorios y salas</h1>} />
          <Route path="/appointments/rooms/:id/edit" element={<RoomEditPage />} />
        </Routes>
      </MemoryRouter>
    </ToastContext.Provider>,
  );
}

describe('RoomEditPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(roomsApi.getById).mockResolvedValue(room);
    vi.mocked(roomsApi.listBranches).mockResolvedValue([
      { id: SUCURSAL, nombre: 'Sucursal Centro', estado: true },
    ]);
  });

  it('precarga el nombre actual y la sucursal del consultorio', async () => {
    renderPage();

    expect(await screen.findByDisplayValue('Consultorio 1')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Sucursal Centro')).toBeDisabled();
    expect(roomsApi.getById).toHaveBeenCalledWith(ROOM);
  });

  it('Cambiar el nombre y guardar: envía el nuevo nombre y vuelve al listado', async () => {
    vi.mocked(roomsApi.update).mockResolvedValue({ ...room, nombre: 'Consultorio General' });
    renderPage();

    const input = await screen.findByDisplayValue('Consultorio 1');
    await userEvent.clear(input);
    await userEvent.type(input, 'Consultorio General');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(roomsApi.update).toHaveBeenCalledWith(ROOM, { nombre: 'Consultorio General' });
    expect(showToast).toHaveBeenCalledWith('Consultorio actualizado correctamente', 'success');
    expect(await screen.findByRole('heading', { name: 'Consultorios y salas' })).toBeInTheDocument();
  });

  it('Intentar asignar un nombre que ya existe: lo indica y no vuelve al listado', async () => {
    vi.mocked(roomsApi.update).mockRejectedValue(
      new ApiError('Ya existe un consultorio con ese nombre en esa sucursal', 409, {
        errors: ['Ya existe un consultorio con ese nombre en esa sucursal'],
      }),
    );
    renderPage();

    const input = await screen.findByDisplayValue('Consultorio 1');
    await userEvent.clear(input);
    await userEvent.type(input, 'Consultorio 2');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(await screen.findByText('Ya existe un consultorio con ese nombre en esa sucursal')).toBeInTheDocument();
    expect(screen.getByLabelText(/nombre/i)).toHaveAttribute('aria-invalid', 'true');
    expect(showToast).not.toHaveBeenCalled();
  });

  it('no envía el formulario con el nombre vacío', async () => {
    renderPage();

    const input = await screen.findByDisplayValue('Consultorio 1');
    await userEvent.clear(input);
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(screen.getByText('Ingrese el nombre del consultorio')).toBeInTheDocument();
    expect(roomsApi.update).not.toHaveBeenCalled();
  });

  it('informa cuando el consultorio no existe', async () => {
    vi.mocked(roomsApi.getById).mockRejectedValue(
      new ApiError('El consultorio no existe', 404, { errors: ['El consultorio no existe'] }),
    );
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('El consultorio no existe');
  });
});
