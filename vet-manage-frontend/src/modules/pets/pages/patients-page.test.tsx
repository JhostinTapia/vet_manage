import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastContext } from '../../../common/components/toast-context';
import { patientApi } from '../services/patient.service';
import type { PatientSearchItem } from '../types';
import { PatientsPage } from './patients-page';

vi.mock('../services/species.service', () => ({ speciesApi: { listActiveSpecies: vi.fn(async () => []) } }));
vi.mock('../services/breed.service', () => ({ breedApi: { listActiveBreeds: vi.fn(async () => []) } }));
vi.mock('../services/patient.service', () => ({
  patientApi: {
    searchPatients: vi.fn(),
    inactivatePatient: vi.fn(),
    activatePatient: vi.fn(),
    deactivatePatient: vi.fn(),
    updatePatient: vi.fn(),
  },
}));

let permissions = new Set<string>();
vi.mock('../../auth/auth-context', () => ({
  useAuth: () => ({ hasPermission: (p: string) => permissions.has(p) }),
}));

const showToast = vi.fn();

const firulais: PatientSearchItem = {
  id: 'pt-1',
  code: 'PAC-000001',
  name: 'Firulais',
  gender: 'MALE',
  birthDate: '10-05-2024',
  weightKg: 12.5,
  heightCm: 45,
  reproductiveStatus: 'STERILIZED',
  color: 'Café',
  status: 'ACTIVE',
  client: { identification: '0961441234', firstName: 'Ana', lastName: 'Pérez', status: 'ACTIVE' },
  species: { id: 'sp-1', name: 'Canino' },
  breed: { id: 'br-1', name: 'Labrador' },
};

const patientPage = (overrides: Record<string, unknown> = {}) => ({
  items: [firulais],
  total: 1,
  page: 1,
  pageSize: 20,
  totalPages: 1,
  ...overrides,
});

function renderPage() {
  return render(
    <ToastContext.Provider value={{ showToast, dismissToast: vi.fn(), confirm: vi.fn(async () => true) }}>
      <MemoryRouter>
        <PatientsPage />
      </MemoryRouter>
    </ToastContext.Provider>,
  );
}

describe('PatientsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    permissions = new Set(['pets:read', 'pets:create', 'pets:inactivate', 'pets:deactivate', 'pets:update', 'pets:activate']);
    vi.mocked(patientApi.searchPatients).mockResolvedValue(patientPage());
  });

  it('muestra el enlace «Registrar paciente» hacia /pets/new según pets:create', () => {
    const { unmount } = renderPage();
    expect(screen.getByRole('link', { name: /registrar paciente/i })).toHaveAttribute('href', '/pets/new');
    unmount();

    permissions = new Set(['pets:read']);
    renderPage();
    expect(screen.queryByRole('link', { name: /registrar paciente/i })).not.toBeInTheDocument();
  });

  it('muestra la tabla de seis columnas sin botones de acción de estado en las filas', async () => {
    renderPage();

    const table = await screen.findByRole('table', { name: /pacientes/i });
    const headers = within(table).getAllByRole('columnheader').map((th) => th.textContent);
    expect(headers).toEqual(['Paciente', 'Especie y raza', 'Sexo y edad', 'Propietario', 'Estado', 'Acciones']);

    expect(within(table).getByText('Firulais')).toBeInTheDocument();
    expect(within(table).getByText('PAC-000001')).toBeInTheDocument();
    expect(within(table).getByText('Canino')).toBeInTheDocument();
    expect(within(table).getByText('Labrador')).toBeInTheDocument();
    expect(within(table).getByText('Ana Pérez')).toBeInTheDocument();
    expect(within(table).getByRole('button', { name: 'Ver resumen de Firulais' })).toBeInTheDocument();
    expect(within(table).queryByRole('button', { name: /inactivar/i })).not.toBeInTheDocument();
    expect(within(table).queryByRole('button', { name: /activar/i })).not.toBeInTheDocument();
  });

  it('abre el panel de resumen con cifras, propietario y enlace «Abrir ficha clínica» y cierra con Esc', async () => {
    renderPage();
    const viewBtn = await screen.findByRole('button', { name: 'Ver resumen de Firulais' });

    await userEvent.click(viewBtn);
    const panel = screen.getByRole('dialog', { name: 'Resumen de Firulais' });
    expect(within(panel).getByText('12.5 kg')).toBeInTheDocument();
    expect(within(panel).getByText('45 cm')).toBeInTheDocument();
    expect(within(panel).getByText('Ana Pérez')).toBeInTheDocument();
    expect(within(panel).getByRole('link', { name: /abrir ficha clínica/i })).toHaveAttribute('href', '/pets/pt-1');

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(viewBtn).toHaveFocus();
  });

  it('busca con el término ingresado, valida 2 caracteres y limpia con Limpiar', async () => {
    const user = userEvent.setup();
    renderPage();
    await screen.findByRole('table', { name: /pacientes/i });

    expect(screen.queryByRole('button', { name: 'Limpiar' })).not.toBeInTheDocument();

    const input = screen.getByLabelText(/buscar pacientes/i);
    await user.type(input, 'a');
    await user.click(screen.getByRole('button', { name: 'Buscar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Ingrese al menos 2 caracteres para buscar por nombre o el código del paciente',
    );
    expect(patientApi.searchPatients).toHaveBeenCalledTimes(1);

    await user.clear(input);
    await user.type(input, ' jos ');
    await user.click(screen.getByRole('button', { name: 'Buscar' }));
    await waitFor(() =>
      expect(patientApi.searchPatients).toHaveBeenLastCalledWith({ search: 'jos', page: 1, pageSize: 20 }),
    );

    await user.click(screen.getByRole('button', { name: 'Limpiar' }));
    await waitFor(() =>
      expect(patientApi.searchPatients).toHaveBeenLastCalledWith({ search: undefined, page: 1, pageSize: 20 }),
    );
    expect(input).toHaveValue('');
  });

  it('muestra el estado vacío cuando no hay resultados', async () => {
    vi.mocked(patientApi.searchPatients).mockResolvedValue(patientPage({ items: [], total: 0, totalPages: 0 }));
    renderPage();

    expect(await screen.findByText('No se encontraron pacientes que coincidan con la búsqueda')).toBeInTheDocument();
    expect(screen.queryByRole('table', { name: /pacientes/i })).not.toBeInTheDocument();
  });

  it('inactiva desde el panel de resumen y actualiza panel y fila', async () => {
    vi.mocked(patientApi.inactivatePatient).mockResolvedValue({ id: 'pt-1', status: 'INACTIVE' });
    renderPage();

    await userEvent.click(await screen.findByRole('button', { name: 'Ver resumen de Firulais' }));
    const panel = screen.getByRole('dialog', { name: 'Resumen de Firulais' });
    await userEvent.click(within(panel).getByRole('button', { name: 'Inactivar' }));

    const dialog = screen.getByRole('dialog', { name: 'Inactivar paciente' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Confirmar' }));

    await waitFor(() => expect(patientApi.inactivatePatient).toHaveBeenCalledWith('pt-1'));
    expect(showToast).toHaveBeenCalledWith('Paciente inactivado exitosamente', 'success');
    expect(within(panel).getByText('Inactivo')).toBeInTheDocument();
    expect(within(screen.getByRole('table', { name: /pacientes/i })).getByText('Inactivo')).toBeInTheDocument();
  });

  it('oculta Inactivar en el panel sin permiso pets:inactivate', async () => {
    permissions = new Set(['pets:read']);
    renderPage();

    await userEvent.click(await screen.findByRole('button', { name: 'Ver resumen de Firulais' }));
    const panel = screen.getByRole('dialog', { name: 'Resumen de Firulais' });
    expect(within(panel).queryByRole('button', { name: 'Inactivar' })).not.toBeInTheDocument();
  });

  it('da de baja con motivo obligatorio desde el panel y muestra los datos de baja', async () => {
    vi.mocked(patientApi.deactivatePatient).mockResolvedValue({
      id: 'pt-1',
      status: 'DEACTIVATED',
      deactivatedAt: '2026-12-10T14:00:00.000Z',
      deactivationReason: 'Traslado definitivo',
      deactivatedBy: 'Dra. Ana',
    });
    renderPage();

    await userEvent.click(await screen.findByRole('button', { name: 'Ver resumen de Firulais' }));
    const panel = screen.getByRole('dialog', { name: 'Resumen de Firulais' });
    await userEvent.click(within(panel).getByRole('button', { name: 'Dar de baja' }));

    const dialog = screen.getByRole('dialog', { name: 'Dar de baja paciente' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Confirmar baja' }));
    expect(within(dialog).getByText('Ingrese el motivo de la baja')).toBeInTheDocument();
    expect(patientApi.deactivatePatient).not.toHaveBeenCalled();

    await userEvent.type(within(dialog).getByLabelText(/motivo de la baja/i), 'Traslado definitivo');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Confirmar baja' }));

    await waitFor(() => expect(patientApi.deactivatePatient).toHaveBeenCalledWith('pt-1', 'Traslado definitivo'));
    expect(showToast).toHaveBeenCalledWith('Paciente dado de baja exitosamente', 'success');
    const data = within(panel).getByLabelText('Datos de la baja');
    expect(data).toHaveTextContent('Traslado definitivo');
    expect(data).toHaveTextContent('Dra. Ana');
  });

  it('navega a la página siguiente conservando el término', async () => {
    vi.mocked(patientApi.searchPatients).mockImplementation(async (query) =>
      patientPage({ page: query?.page ?? 1, total: 40, totalPages: 2 }),
    );
    const user = userEvent.setup();
    renderPage();
    await screen.findByRole('button', { name: 'Siguiente' });

    await user.type(screen.getByLabelText(/buscar pacientes/i), 'ana');
    await user.click(screen.getByRole('button', { name: 'Buscar' }));
    await waitFor(() =>
      expect(patientApi.searchPatients).toHaveBeenLastCalledWith(expect.objectContaining({ search: 'ana' })),
    );

    await user.click(screen.getByRole('button', { name: 'Siguiente' }));
    await waitFor(() =>
      expect(patientApi.searchPatients).toHaveBeenLastCalledWith({ search: 'ana', page: 2, pageSize: 20 }),
    );
    expect(await screen.findByText('Página 2 de 2')).toBeInTheDocument();
  });
});
