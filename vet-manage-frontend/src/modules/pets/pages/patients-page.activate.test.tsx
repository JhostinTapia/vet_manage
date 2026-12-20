import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastContext } from '../../../common/components/toast-context';
import { ApiError } from '../../../infrastructure/api/http-client';
import { patientApi } from '../services/patient.service';
import type { PatientSearchItem } from '../types';
import { PatientsPage } from './patients-page';

vi.mock('../services/species.service', () => ({ speciesApi: { listActiveSpecies: vi.fn(async () => []) } }));
vi.mock('../services/breed.service', () => ({ breedApi: { listActiveBreeds: vi.fn(async () => []) } }));
vi.mock('../services/patient.service', () => ({
  patientApi: { searchPatients: vi.fn(), activatePatient: vi.fn() },
}));

let permissions = new Set<string>();
vi.mock('../../auth/auth-context', () => ({ useAuth: () => ({ hasPermission: (key: string) => permissions.has(key) }) }));

const showToast = vi.fn();

const nube: PatientSearchItem = {
  id: 'pt-11',
  code: 'PAC-000011',
  name: 'Nube Inactiva',
  gender: 'FEMALE',
  birthDate: '04-04-2022',
  weightKg: 3.5,
  heightCm: 22,
  reproductiveStatus: 'STERILIZED',
  color: 'Gris',
  status: 'INACTIVE',
  client: { identification: '1105016669', firstName: 'Ana', lastName: 'Ruiz', status: 'ACTIVE' },
  species: { id: 'sp-2', name: 'Felino' },
  breed: { id: 'br-3', name: 'Mestizo' },
};

async function openSummary(patient: PatientSearchItem, keys: string[]) {
  permissions = new Set(keys);
  vi.mocked(patientApi.searchPatients).mockResolvedValue({ items: [patient], total: 1, page: 1, pageSize: 20, totalPages: 1 });
  render(
    <ToastContext.Provider value={{ showToast, dismissToast: vi.fn(), confirm: vi.fn(async () => true) }}>
      <MemoryRouter>
        <PatientsPage />
      </MemoryRouter>
    </ToastContext.Provider>,
  );
  await userEvent.click(await screen.findByRole('button', { name: `Ver resumen de ${patient.name}` }));
  return screen.getByRole('dialog', { name: `Resumen de ${patient.name}` });
}

const RECEPTIONIST = ['pets:read', 'pets:activate'];

describe('PatientsPage – activar paciente desde el panel (HU-11)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(patientApi.activatePatient).mockResolvedValue({ id: 'pt-11', status: 'ACTIVE' });
  });

  it('confirma «Inactivo → Activo» en ConfirmDialog, activa y actualiza panel y fila', async () => {
    const panel = await openSummary(nube, RECEPTIONIST);

    await userEvent.click(within(panel).getByRole('button', { name: 'Activar' }));
    const dialog = screen.getByRole('dialog', { name: 'Activar paciente' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Sí, activar' }));

    await waitFor(() => expect(patientApi.activatePatient).toHaveBeenCalledWith('pt-11'));
    expect(showToast).toHaveBeenCalledWith('Paciente activado exitosamente', 'success');
    await waitFor(() => expect(within(panel).getAllByText('Activo')).toHaveLength(2));
    expect(within(panel).queryByRole('button', { name: 'Activar' })).not.toBeInTheDocument();
    expect(within(screen.getByRole('table', { name: 'Pacientes' })).getByText('Activo')).toBeInTheDocument();
  });

  it('al cancelar la confirmación no llama a la API y sigue «Inactivo»', async () => {
    const panel = await openSummary(nube, RECEPTIONIST);

    await userEvent.click(within(panel).getByRole('button', { name: 'Activar' }));
    const dialog = screen.getByRole('dialog', { name: 'Activar paciente' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }));

    expect(patientApi.activatePatient).not.toHaveBeenCalled();
    expect(within(panel).getByText('Inactivo')).toBeInTheDocument();
  });

  it.each([['De baja', 'DEACTIVATED'], ['Activo', 'ACTIVE']] as const)(
    'no muestra «Activar» para un paciente %s',
    async (_, status) => {
      const panel = await openSummary({ ...nube, status }, RECEPTIONIST);
      expect(within(panel).queryByRole('button', { name: 'Activar' })).not.toBeInTheDocument();
    },
  );

  it('no muestra «Activar» sin pets:activate', async () => {
    const panel = await openSummary(nube, ['pets:read', 'pets:update']);
    expect(within(panel).queryByRole('button', { name: 'Activar' })).not.toBeInTheDocument();
  });

  it('si la API rechaza, muestra su mensaje en toast y el paciente sigue «Inactivo»', async () => {
    vi.mocked(patientApi.activatePatient).mockRejectedValueOnce(new ApiError('No se puede activar un paciente dado de baja', 400));
    const panel = await openSummary(nube, RECEPTIONIST);

    await userEvent.click(within(panel).getByRole('button', { name: 'Activar' }));
    const dialog = screen.getByRole('dialog', { name: 'Activar paciente' });
    await userEvent.click(within(dialog).getByRole('button', { name: 'Sí, activar' }));

    await waitFor(() => expect(showToast).toHaveBeenCalledWith('No se puede activar un paciente dado de baja', 'error'));
    expect(within(panel).getByText('Inactivo')).toBeInTheDocument();
  });

  it.each([
    ['dado de baja', 'DEACTIVATED', 'El cliente está dado de baja: este paciente no se puede activar.'],
    ['inactivo', 'INACTIVE', 'Active primero al cliente para poder activar a este paciente.'],
  ] as const)('con el cliente %s no muestra «Activar» y explica por qué', async (_, clientStatus, notice) => {
    const panel = await openSummary({ ...nube, client: { ...nube.client, status: clientStatus } }, RECEPTIONIST);

    expect(within(panel).queryByRole('button', { name: 'Activar' })).not.toBeInTheDocument();
    expect(within(panel).getByRole('note')).toHaveTextContent(notice);
  });
});
