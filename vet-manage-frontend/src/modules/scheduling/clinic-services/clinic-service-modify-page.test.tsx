import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastContext } from '../../../common/components/toast-context';
import { ApiError } from '../../../infrastructure/api/http-client';
import { ClinicServiceModifyPage } from './clinic-service-modify-page';
import { clinicServicesApi } from './clinic-services-api';

vi.mock('./clinic-services-api', () => ({ clinicServicesApi: { get: vi.fn(), modify: vi.fn() } }));

const showToast = vi.fn();
const VACUNACION = {
  id: 'svc-1',
  nombre: 'Vacunación',
  descripcion: 'Aplicación de vacunas',
  duracionMaximaMin: 30,
  estado: true,
  creadoEn: '2026-11-01T00:00:00.000Z',
};

function renderPage() {
  return render(
    <ToastContext.Provider value={{ showToast, dismissToast: vi.fn(), confirm: vi.fn(async () => true) }}>
      <MemoryRouter initialEntries={['/appointments/clinic-services/svc-1/edit']}>
        <Routes>
          <Route path="/appointments/clinic-services" element={<h1>Catálogo de servicios</h1>} />
          <Route path="/appointments/clinic-services/:id/edit" element={<ClinicServiceModifyPage />} />
        </Routes>
      </MemoryRouter>
    </ToastContext.Provider>,
  );
}

const save = () => userEvent.click(screen.getByRole('button', { name: 'Guardar cambios' }));

describe('ClinicServiceModifyPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(clinicServicesApi.get).mockResolvedValue(VACUNACION);
  });

  it('precarga el nombre, la descripción y la duración actuales', async () => {
    renderPage();

    expect(await screen.findByRole('heading', { name: 'Modificar Vacunación' })).toBeInTheDocument();
    expect(screen.getByLabelText(/nombre/i)).toHaveValue('Vacunación');
    expect(screen.getByLabelText(/descripción/i)).toHaveValue('Aplicación de vacunas');
    expect(screen.getByLabelText(/duración máxima/i)).toHaveValue('30');
    expect(clinicServicesApi.get).toHaveBeenCalledWith('svc-1');
  });

  it('Corregir la descripción de un servicio: guarda, avisa y vuelve al catálogo', async () => {
    vi.mocked(clinicServicesApi.modify).mockResolvedValue(VACUNACION);
    renderPage();
    const description = await screen.findByLabelText(/descripción/i);

    fireEvent.change(description, { target: { value: 'Aplicación de vacunas según el calendario de vacunación del paciente' } });
    await save();

    expect(clinicServicesApi.modify).toHaveBeenCalledWith('svc-1', {
      nombre: 'Vacunación',
      descripcion: 'Aplicación de vacunas según el calendario de vacunación del paciente',
      duracionMaximaMin: 30,
    });
    expect(showToast).toHaveBeenCalledWith('Servicio actualizado correctamente', 'success');
    expect(await screen.findByRole('heading', { name: 'Catálogo de servicios' })).toBeInTheDocument();
  });

  it('Intentar cambiar el nombre por uno existente: muestra el mensaje debajo del nombre', async () => {
    vi.mocked(clinicServicesApi.modify).mockRejectedValue(
      new ApiError('Ya existe un servicio con ese nombre', 409, { errors: ['Ya existe un servicio con ese nombre'] }),
    );
    renderPage();
    const name = await screen.findByLabelText(/nombre/i);

    await userEvent.clear(name);
    await userEvent.type(name, 'Consulta General');
    await save();

    expect(await screen.findByText('Ya existe un servicio con ese nombre')).toBeInTheDocument();
    expect(showToast).not.toHaveBeenCalled();
  });

  it('Intentar dejar el servicio sin nombre o sin descripción: no envía y conserva el formulario', async () => {
    renderPage();
    await userEvent.clear(await screen.findByLabelText(/nombre/i));
    fireEvent.change(screen.getByLabelText(/descripción/i), { target: { value: '   ' } });

    await save();

    expect(screen.getByText('Ingrese el nombre del servicio')).toBeInTheDocument();
    expect(screen.getByText('Ingrese la descripción del servicio')).toBeInTheDocument();
    expect(clinicServicesApi.modify).not.toHaveBeenCalled();
  });

  it('Intentar modificar un servicio sin permiso o sin cambios: muestra el rechazo de la API', async () => {
    vi.mocked(clinicServicesApi.modify).mockRejectedValue(new ApiError('No tiene permisos para realizar esta acción', 403));
    renderPage();
    await screen.findByLabelText(/nombre/i);

    await save();

    expect(await screen.findByRole('alert')).toHaveTextContent('No tiene permisos para realizar esta acción');
  });

  it('muestra el error si el servicio no existe', async () => {
    vi.mocked(clinicServicesApi.get).mockRejectedValue(new ApiError('El servicio no existe', 404));
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('El servicio no existe');
  });
});
