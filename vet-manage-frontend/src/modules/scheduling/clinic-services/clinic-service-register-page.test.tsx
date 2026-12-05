import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastContext } from '../../../common/components/toast-context';
import { ApiError } from '../../../infrastructure/api/http-client';
import { ClinicServiceRegisterPage } from './clinic-service-register-page';
import { clinicServicesApi } from './clinic-services-api';

vi.mock('./clinic-services-api', () => ({ clinicServicesApi: { register: vi.fn() } }));

const showToast = vi.fn();

function renderPage() {
  return render(
    <ToastContext.Provider value={{ showToast, dismissToast: vi.fn(), confirm: vi.fn(async () => true) }}>
      <MemoryRouter initialEntries={['/appointments/clinic-services/new']}>
        <Routes>
          <Route path="/appointments/clinic-services" element={<h1>Catálogo de servicios</h1>} />
          <Route path="/appointments/clinic-services/new" element={<ClinicServiceRegisterPage />} />
        </Routes>
      </MemoryRouter>
    </ToastContext.Provider>,
  );
}

async function fill(nombre: string, descripcion: string) {
  if (nombre) await userEvent.type(screen.getByLabelText(/nombre/i), nombre);
  if (descripcion) fireEvent.change(screen.getByLabelText(/descripción/i), { target: { value: descripcion } });
  await userEvent.click(screen.getByRole('button', { name: 'Registrar servicio' }));
}

describe('ClinicServiceRegisterPage', () => {
  beforeEach(() => vi.clearAllMocks());

  it('Registrar un servicio nuevo: guarda, avisa y vuelve al catálogo', async () => {
    vi.mocked(clinicServicesApi.register).mockResolvedValue({} as never);
    renderPage();

    await fill('Control postoperatorio', 'Revisión de la herida y del estado general después de una cirugía');

    expect(clinicServicesApi.register).toHaveBeenCalledWith({
      nombre: 'Control postoperatorio',
      descripcion: 'Revisión de la herida y del estado general después de una cirugía',
      duracionMaximaMin: 30,
    });
    expect(showToast).toHaveBeenCalledWith('Servicio registrado correctamente', 'success');
    expect(await screen.findByRole('heading', { name: 'Catálogo de servicios' })).toBeInTheDocument();
  });

  it('Intentar registrar un nombre repetido: muestra el mensaje debajo del nombre', async () => {
    vi.mocked(clinicServicesApi.register).mockRejectedValue(
      new ApiError('Ya existe un servicio con ese nombre', 409, { errors: ['Ya existe un servicio con ese nombre'] }),
    );
    renderPage();

    await fill('vacunación', 'Aplicación de vacunas');

    expect(await screen.findByText('Ya existe un servicio con ese nombre')).toBeInTheDocument();
    expect(screen.getByLabelText(/nombre/i)).toHaveAttribute('aria-invalid', 'true');
    expect(showToast).not.toHaveBeenCalled();
  });

  it('Intentar guardar sin nombre o sin descripción: no envía la solicitud', async () => {
    renderPage();

    await fill('   ', '');

    expect(screen.getByText('Ingrese el nombre del servicio')).toBeInTheDocument();
    expect(screen.getByText('Ingrese la descripción del servicio')).toBeInTheDocument();
    expect(clinicServicesApi.register).not.toHaveBeenCalled();
  });

  it('Intentar guardar una descripción demasiado larga', async () => {
    renderPage();

    await fill('Control postoperatorio', 'a'.repeat(501));

    expect(screen.getByText('La descripción no puede superar 500 caracteres', { selector: '[role="alert"]' })).toBeInTheDocument();
    expect(clinicServicesApi.register).not.toHaveBeenCalled();
  });

  it('Intentar registrar un servicio sin permiso: muestra el rechazo de la API', async () => {
    vi.mocked(clinicServicesApi.register).mockRejectedValue(new ApiError('No tiene permisos para realizar esta acción', 403));
    renderPage();

    await fill('Control postoperatorio', 'Revisión');

    expect(await screen.findByRole('alert')).toHaveTextContent('No tiene permisos para realizar esta acción');
  });
});
