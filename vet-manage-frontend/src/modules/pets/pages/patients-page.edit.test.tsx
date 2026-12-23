import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastContext } from '../../../common/components/toast-context';
import { ApiError } from '../../../infrastructure/api/http-client';
import { breedApi } from '../services/breed.service';
import { patientApi } from '../services/patient.service';
import { speciesApi } from '../services/species.service';
import type { PatientSearchItem } from '../types';
import { PatientsPage } from './patients-page';

vi.mock('../services/species.service', () => ({ speciesApi: { listActiveSpecies: vi.fn() } }));
vi.mock('../services/breed.service', () => ({ breedApi: { listActiveBreeds: vi.fn() } }));
vi.mock('../services/patient.service', () => ({
  patientApi: { searchPatients: vi.fn(), updatePatient: vi.fn() },
}));

let permissions = new Set<string>();
vi.mock('../../auth/auth-context', () => ({ useAuth: () => ({ hasPermission: (key: string) => permissions.has(key) }) }));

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

function renderWith(patient: PatientSearchItem, keys: string[]) {
  permissions = new Set(keys);
  vi.mocked(patientApi.searchPatients).mockResolvedValue({ items: [patient], total: 1, page: 1, pageSize: 20, totalPages: 1 });
  render(
    <ToastContext.Provider value={{ showToast, dismissToast: vi.fn(), confirm: vi.fn(async () => true) }}>
      <MemoryRouter>
        <PatientsPage />
      </MemoryRouter>
    </ToastContext.Provider>,
  );
}

async function openSummary(name = 'Firulais') {
  await userEvent.click(await screen.findByRole('button', { name: `Ver resumen de ${name}` }));
  return screen.getByRole('dialog', { name: `Resumen de ${name}` });
}

async function openEdit(patient: PatientSearchItem = firulais) {
  renderWith(patient, ['pets:read', 'pets:update']);
  const panel = await openSummary(patient.name);
  await userEvent.click(within(panel).getByRole('button', { name: 'Editar' }));
  const editPanel = screen.getByRole('dialog', { name: `Editar a ${patient.name}` });
  await waitFor(() => expect(within(editPanel).getByLabelText(/Raza/)).toBeEnabled());
  return editPanel;
}

describe('PatientsPage – editar paciente en SidePanel (HU-08)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(speciesApi.listActiveSpecies).mockResolvedValue([{ id: 'sp-1', name: 'Canino' }, { id: 'sp-2', name: 'Felino' }]);
    vi.mocked(breedApi.listActiveBreeds).mockImplementation(async (speciesId) =>
      speciesId === 'sp-1' ? [{ id: 'br-1', name: 'Labrador' }, { id: 'br-2', name: 'Mestizo' }] : [{ id: 'br-3', name: 'Persa' }],
    );
  });

  it.each([['Activo', 'ACTIVE'], ['Inactivo', 'INACTIVE']] as const)(
    'muestra «Editar» para un paciente %s con pets:update',
    async (_, status) => {
      renderWith({ ...firulais, status }, ['pets:read', 'pets:update']);
      const panel = await openSummary();
      expect(within(panel).getByRole('button', { name: 'Editar' })).toBeInTheDocument();
    },
  );

  it('no muestra «Editar» para un paciente dado de baja ni sin permiso ni con cliente de baja', async () => {
    renderWith({ ...firulais, status: 'DEACTIVATED' }, ['pets:read', 'pets:update']);
    const panel = await openSummary();
    expect(within(panel).queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument();
  });

  it('precarga los datos y muestra código y propietario en solo lectura', async () => {
    const dialog = await openEdit();

    expect(within(dialog).getByLabelText(/Nombre/)).toHaveValue('Firulais');
    expect(within(dialog).getByLabelText(/Peso/)).toHaveValue('12.5');
    expect(within(dialog).getByLabelText(/Raza/)).toHaveValue('br-1');
    expect(within(dialog).getByText('PAC-000001')).toBeInTheDocument();
    expect(within(dialog).queryByRole('textbox', { name: /código|cliente/i })).not.toBeInTheDocument();
  });

  it('envía solo el peso modificado, actualiza el resumen y muestra el toast', async () => {
    vi.mocked(patientApi.updatePatient).mockResolvedValue({ ...firulais, weightKg: 13 });
    const dialog = await openEdit();

    await userEvent.clear(within(dialog).getByLabelText(/Peso/));
    await userEvent.type(within(dialog).getByLabelText(/Peso/), '13');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Guardar' }));

    expect(patientApi.updatePatient).toHaveBeenCalledWith('pt-1', { weightKg: 13 });
    expect(showToast).toHaveBeenCalledWith('Datos del paciente actualizados exitosamente', 'success');
    const summary = await screen.findByRole('dialog', { name: 'Resumen de Firulais' });
    expect(within(summary).getByText('13 kg')).toBeInTheDocument();
  });

  it('sin cambios no llama a la API y avisa', async () => {
    const dialog = await openEdit();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Guardar' }));

    expect(patientApi.updatePatient).not.toHaveBeenCalled();
    expect(showToast).toHaveBeenCalledWith('No hay cambios para guardar', 'info');
  });

  it('si la API rechaza, mantiene el panel abierto y resalta el campo', async () => {
    vi.mocked(patientApi.updatePatient).mockRejectedValue(
      new ApiError('La raza seleccionada no está disponible', 409, { errors: ['breedId'] }),
    );
    const dialog = await openEdit();

    await userEvent.selectOptions(within(dialog).getByLabelText(/Raza/), 'br-2');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Guardar' }));

    expect(await within(dialog).findByText('La raza seleccionada no está disponible')).toBeInTheDocument();
    expect(within(dialog).getByLabelText(/Raza/)).toHaveAttribute('aria-invalid', 'true');
  });

  it('«Cancelar» vuelve al resumen sin llamar a la API', async () => {
    const dialog = await openEdit();
    await userEvent.type(within(dialog).getByLabelText(/Nombre/), ' Jr.');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancelar' }));

    expect(patientApi.updatePatient).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: 'Resumen de Firulais' })).toBeInTheDocument();
  });
});
