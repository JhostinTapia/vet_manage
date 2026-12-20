import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastContext } from '../../../common/components/toast-context';
import { ApiError } from '../../../infrastructure/api/http-client';
import { vaccinationsApi } from '../../vaccinations/services/vaccinations-api';
import { breedApi } from '../services/breed.service';
import { clinicalHistoryApi } from '../services/clinical-history.service';
import { patientApi } from '../services/patient.service';
import { speciesApi } from '../services/species.service';
import type { ClinicalHistory, PatientSearchItem } from '../types';
import { PatientRecordPage } from './patient-record-page';

vi.mock('../services/patient.service', () => ({
  patientApi: { findById: vi.fn(), updatePatient: vi.fn() },
}));
vi.mock('../services/clinical-history.service', () => ({
  clinicalHistoryApi: { getByPatient: vi.fn(), register: vi.fn(), correct: vi.fn() },
}));
vi.mock('../services/species.service', () => ({
  speciesApi: { listActiveSpecies: vi.fn() },
}));
vi.mock('../services/breed.service', () => ({
  breedApi: { listActiveBreeds: vi.fn() },
}));
vi.mock('../../vaccinations/services/vaccinations-api', () => ({
  vaccinationsApi: { listByPatient: vi.fn(), listVaccines: vi.fn(), register: vi.fn(), update: vi.fn(), listChanges: vi.fn() },
}));

let permissions = new Set<string>();
vi.mock('../../auth/auth-context', () => ({
  useAuth: () => ({ hasPermission: (key: string) => permissions.has(key) }),
}));

const showToast = vi.fn();

const luna: PatientSearchItem = {
  id: 'pt-1',
  code: 'PAC-000001',
  name: 'Luna',
  gender: 'FEMALE',
  birthDate: '10-05-2023',
  weightKg: 14.5,
  heightCm: 48,
  reproductiveStatus: 'STERILIZED',
  color: 'Dorado',
  status: 'ACTIVE',
  client: { identification: '0961441234', firstName: 'Ana', lastName: 'Pérez', status: 'ACTIVE' },
  species: { id: 'sp-1', name: 'Canino' },
  breed: { id: 'br-1', name: 'Labrador' },
};

const sampleHistory: ClinicalHistory = {
  id: 'ch-1',
  historyNumber: 'HC-000124',
  patientId: 'pt-1',
  antecedents: 'Paciente vacunada al día sin cirugías previas',
  currentStatus: 'Buen estado general y apetito normal',
  createdByUserId: 'u-1',
  createdByName: 'Dra. Valeria',
  createdAt: '2026-12-01T15:00:00.000Z',
  updatedAt: '2026-12-01T15:00:00.000Z',
  corrections: [],
};

function renderRecord(path = '/pets/pt-1') {
  return render(
    <ToastContext.Provider value={{ showToast, dismissToast: vi.fn(), confirm: vi.fn(async () => true) }}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/pets/:patientId" element={<PatientRecordPage />} />
          <Route path="/pets" element={<div>Listado de pacientes</div>} />
        </Routes>
      </MemoryRouter>
    </ToastContext.Provider>,
  );
}

describe('PatientRecordPage (/pets/:patientId)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    permissions = new Set([
      'pets:read',
      'pets:update',
      'medical-history:read',
      'medical-history:create',
      'vaccinations:read',
      'vaccinations:create',
    ]);
    vi.mocked(patientApi.findById).mockResolvedValue(luna);
    vi.mocked(clinicalHistoryApi.getByPatient).mockResolvedValue({
      clinicalHistory: sampleHistory,
      canRegister: false,
      canCorrect: true,
    });
    vi.mocked(vaccinationsApi.listByPatient).mockResolvedValue([]);
    vi.mocked(speciesApi.listActiveSpecies).mockResolvedValue([{ id: 'sp-1', name: 'Canino' }]);
    vi.mocked(breedApi.listActiveBreeds).mockResolvedValue([{ id: 'br-1', name: 'Labrador' }]);
  });

  it('carga la ficha por findById y muestra la cabecera y la historia clínica', async () => {
    renderRecord();

    expect(await screen.findByRole('heading', { level: 1, name: 'Luna' })).toBeInTheDocument();
    expect(screen.getByText('PAC-000001')).toBeInTheDocument();
    expect(await screen.findByText('HC-000124')).toBeInTheDocument();
    expect(screen.getByText('Paciente vacunada al día sin cirugías previas')).toBeInTheDocument();
  });

  it('muestra «Paciente no encontrado» y enlace al listado cuando la API responde 404', async () => {
    vi.mocked(patientApi.findById).mockRejectedValueOnce(new ApiError('Paciente no encontrado', 404));
    renderRecord();

    expect(await screen.findByText('Paciente no encontrado')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver a pacientes' })).toHaveAttribute('href', '/pets');
  });

  it('oculta pestañas sin permiso y respeta ?tab=vacunacion', async () => {
    permissions = new Set(['pets:read', 'vaccinations:read']);
    renderRecord('/pets/pt-1?tab=vacunacion');

    await screen.findByRole('heading', { level: 1, name: 'Luna' });
    expect(screen.queryByRole('tab', { name: 'Historia clínica' })).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Vacunación' })).toHaveAttribute('aria-selected', 'true');
    expect(await screen.findByText('Esquema de vacunación')).toBeInTheDocument();
  });

  it('registra historia clínica inline cuando el paciente no tiene historia', async () => {
    vi.mocked(clinicalHistoryApi.getByPatient).mockResolvedValue({
      clinicalHistory: null,
      canRegister: true,
      canCorrect: false,
    });
    vi.mocked(clinicalHistoryApi.register).mockResolvedValue(sampleHistory);
    renderRecord();

    await screen.findByRole('heading', { level: 1, name: 'Luna' });
    await userEvent.type(await screen.findByLabelText(/antecedentes/i), 'Sin alergias ni cirugias registradas');
    await userEvent.type(screen.getByLabelText(/estado actual/i), 'Paciente activo con signos vitales estables');
    await userEvent.click(screen.getByRole('button', { name: 'Registrar historia clínica' }));

    await waitFor(() => expect(clinicalHistoryApi.register).toHaveBeenCalled());
    expect(showToast).toHaveBeenCalledWith('Historia clínica registrada exitosamente', 'success');
    expect(await screen.findByText('HC-000124')).toBeInTheDocument();
  });

  it('corrige antecedentes en un SidePanel y muestra la corrección arriba', async () => {
    vi.mocked(clinicalHistoryApi.correct).mockResolvedValue({
      ...sampleHistory,
      corrections: [
        {
          id: 'corr-1',
          clinicalHistoryId: 'ch-1',
          reason: 'Aclaracion de alergia alimentaria',
          antecedents: 'Presenta alergia leve al pollo confirmada',
          createdByUserId: 'u-1',
          createdByName: 'Dra. Valeria',
          createdAt: '2026-12-10T10:00:00.000Z',
        },
      ],
    });
    renderRecord();

    await screen.findByText('HC-000124');
    await userEvent.click(screen.getByRole('button', { name: 'Corregir antecedentes' }));

    const panel = screen.getByRole('dialog', { name: 'Corregir antecedentes' });
    expect(within(panel).getByText('Paciente vacunada al día sin cirugías previas')).toBeInTheDocument();
    await userEvent.type(within(panel).getByLabelText(/razón de la corrección/i), 'Aclaracion de alergia alimentaria');
    await userEvent.type(within(panel).getByLabelText(/antecedente corregido/i), 'Presenta alergia leve al pollo confirmada');
    await userEvent.click(within(panel).getByRole('button', { name: 'Guardar corrección' }));

    await waitFor(() => expect(clinicalHistoryApi.correct).toHaveBeenCalled());
    expect(showToast).toHaveBeenCalledWith('Corrección de antecedentes registrada exitosamente', 'success');
    expect(await screen.findByText('Presenta alergia leve al pollo confirmada')).toBeInTheDocument();
  });

  it('edita los datos del paciente desde la pestaña Datos del paciente y actualiza sin recargar', async () => {
    vi.mocked(patientApi.updatePatient).mockResolvedValue({ ...luna, weightKg: 16 });
    renderRecord('/pets/pt-1?tab=datos');

    await screen.findByRole('heading', { level: 1, name: 'Luna' });
    await userEvent.click(screen.getByRole('button', { name: 'Editar datos' }));

    const panel = screen.getByRole('dialog', { name: 'Editar a Luna' });
    await waitFor(() => expect(within(panel).getByLabelText(/Raza/)).toBeEnabled());
    await userEvent.clear(within(panel).getByLabelText(/Peso/));
    await userEvent.type(within(panel).getByLabelText(/Peso/), '16');
    await userEvent.click(within(panel).getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(patientApi.updatePatient).toHaveBeenCalledWith('pt-1', { weightKg: 16 }));
    expect(showToast).toHaveBeenCalledWith('Datos del paciente actualizados exitosamente', 'success');
    expect((await screen.findAllByText('16 kg')).length).toBeGreaterThanOrEqual(1);
  });
});
