import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../infrastructure/api/http-client';
import { ClinicalAttentionPage } from './clinical-attention-page';

const {
  getContextMock,
  startMock,
  registerMock,
  findPatientMock,
  getHistoryMock,
  getPrescriptionMock,
  savePrescriptionMock,
  downloadPdfMock,
  showToastMock,
  confirmMock,
  permissions,
} = vi.hoisted(() => ({
  getContextMock: vi.fn(),
  startMock: vi.fn(),
  registerMock: vi.fn(),
  findPatientMock: vi.fn(),
  getHistoryMock: vi.fn(),
  getPrescriptionMock: vi.fn(),
  savePrescriptionMock: vi.fn(),
  downloadPdfMock: vi.fn(),
  showToastMock: vi.fn(),
  confirmMock: vi.fn(),
  permissions: new Set<string>(),
}));

vi.mock('../../scheduling/appointments/appointments-api', () => ({
  appointmentsApi: {
    getClinicalAttentionContext: getContextMock,
    startClinicalAttention: startMock,
    registerClinicalAttention: registerMock,
  },
}));

vi.mock('../../pets/services/patient.service', () => ({
  patientApi: { findById: findPatientMock },
}));

vi.mock('../../pets/services/clinical-history.service', () => ({
  clinicalHistoryApi: { getByPatient: getHistoryMock },
}));

vi.mock('../../prescriptions/services/prescriptions-api', () => ({
  prescriptionsApi: {
    get: getPrescriptionMock,
    save: savePrescriptionMock,
    downloadPdf: downloadPdfMock,
  },
}));

vi.mock('../../auth/auth-context', () => ({
  useAuth: () => ({
    session: { user: { firstName: 'Ana', lastName: 'Torres' } },
    hasPermission: (key: string) => permissions.has(key),
  }),
}));

vi.mock('../../../common/components/toast-context', () => ({
  useToast: () => ({ showToast: showToastMock, confirm: confirmMock }),
}));

const baseContext = {
  appointmentId: 'appt-1',
  appointmentStatus: 'EN_CURSO',
  appointmentDate: '2026-12-16T10:00:00Z',
  canStart: false,
  canRegister: true,
  patient: { id: 'p1', name: 'Luna', status: 'ACTIVE' },
  client: { id: 'c1', name: 'Ana Lopez', status: 'ACTIVE' },
  clinicalHistory: { id: 'h1', historyNumber: 'HC-000001' },
  clinicalAttention: null,
};

const samplePatient = {
  id: 'p1',
  code: 'PAC-000001',
  name: 'Luna',
  gender: 'FEMALE' as const,
  birthDate: '10-05-2023',
  weightKg: 24.5,
  heightCm: 55,
  reproductiveStatus: 'STERILIZED' as const,
  color: 'Dorado',
  status: 'ACTIVE' as const,
  client: { identification: '1710000082', firstName: 'Ana', lastName: 'Lopez', status: 'ACTIVE' as const },
  species: { id: 'sp-1', name: 'Canino' },
  breed: { id: 'br-1', name: 'Labrador' },
};

const emptyRxView = {
  appointmentId: 'appt-1',
  appointmentStatus: 'EN_CURSO',
  editable: true,
  readOnlyReason: null,
  clinicalAttentionId: null,
  patient: { id: 'p1', name: 'Luna' },
  client: { id: 'c1', name: 'Ana Lopez' },
  prescription: null,
};

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/appointments/appointments/appt-1/clinical-attention']}>
      <Routes>
        <Route path="/appointments/appointments/:id/clinical-attention" element={<ClinicalAttentionPage />} />
        <Route path="/appointments/appointments" element={<div>lista citas</div>} />
        <Route path="/pets/:patientId" element={<div>ficha paciente</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe('ClinicalAttentionPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    confirmMock.mockResolvedValue(true);
    permissions.clear();
    ['consultations:create', 'medical-history:read', 'prescriptions:export'].forEach((p) => permissions.add(p));
    getContextMock.mockResolvedValue(baseContext);
    findPatientMock.mockResolvedValue(samplePatient);
    getHistoryMock.mockResolvedValue({
      clinicalHistory: {
        id: 'h1',
        historyNumber: 'HC-000001',
        patientId: 'p1',
        antecedents: 'Alergia a penicilina; esterilizada en 2024',
        currentStatus: 'Buen estado general',
        createdByUserId: 'u1',
        createdByName: 'Dra. Ana',
        createdAt: '2026-12-01T10:00:00Z',
        updatedAt: '2026-12-01T10:00:00Z',
        corrections: [],
      },
      canRegister: false,
      canCorrect: true,
    });
    getPrescriptionMock.mockResolvedValue(emptyRxView);
  });

  it('inicia automáticamente una cita CONFIRMADA y muestra cabecera con datos del paciente y antecedentes', async () => {
    getContextMock.mockResolvedValueOnce({ ...baseContext, appointmentStatus: 'CONFIRMADA', canStart: true });
    startMock.mockResolvedValueOnce(baseContext);

    renderPage();

    expect(await screen.findByRole('heading', { level: 1, name: 'Luna' })).toBeInTheDocument();
    expect(startMock).toHaveBeenCalledWith('appt-1');
    expect(await screen.findByText('24.5 kg')).toBeInTheDocument();
    expect(screen.getByText(/Canino · Labrador · Hembra/)).toBeInTheDocument();
    expect(screen.getByText('HC-000001')).toHaveAttribute('href', '/pets/p1?tab=historia');
    expect(await screen.findByText(/Alergia a penicilina/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver historia' })).toHaveAttribute('href', '/pets/p1?tab=historia');
    expect(screen.queryByRole('button', { name: 'Agregar Insumo' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Adjuntar archivo' })).not.toBeInTheDocument();
  });

  it('muestra aviso y enlace «Registrar historia clínica» cuando falta la historia', async () => {
    getContextMock.mockResolvedValueOnce({ ...baseContext, clinicalHistory: null });

    renderPage();

    expect(
      await screen.findByText('Debe registrar la historia clínica del paciente antes de registrar la atención clínica'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Registrar historia clínica' })).toHaveAttribute('href', '/pets/p1?tab=historia');
  });

  it.each([
    ['paciente inactivo', { patient: { id: 'p1', name: 'Luna', status: 'INACTIVE' } }, 'No es posible registrar atención de un paciente inactivo'],
    ['cliente inactivo', { client: { id: 'c1', name: 'Ana Lopez', status: 'INACTIVE' } }, 'No es posible registrar atención de un cliente inactivo'],
    ['cita programada', { appointmentStatus: 'PROGRAMADA' }, "Solo se puede registrar atención de una cita en estado 'En Curso'"],
  ])('bloquea el registro ante %s', async (_, overrides, message) => {
    getContextMock.mockResolvedValueOnce({ ...baseContext, ...overrides });

    renderPage();

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Guardar Atención Clínica' })).toBeDisabled();
  });

  it('bloquea el registro si el usuario no tiene consultations:create', async () => {
    permissions.delete('consultations:create');
    renderPage();

    expect(await screen.findByText('No tiene permisos para registrar atenciones clínicas')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Guardar Atención Clínica' })).toBeDisabled();
  });

  it('deshabilita «Guardar Atención Clínica» mientras faltan obligatorios y muestra errores al salir de los campos', async () => {
    renderPage();

    await screen.findByRole('heading', { level: 1, name: 'Luna' });
    const saveBtn = screen.getByRole('button', { name: 'Guardar Atención Clínica' });
    expect(saveBtn).toBeDisabled();

    const reasonInput = screen.getByPlaceholderText('Describa la razón de la cita');
    fireEvent.blur(reasonInput);
    expect(await screen.findByText('La razón de cita es obligatoria')).toBeInTheDocument();

    fireEvent.change(reasonInput, { target: { value: 'Malestar desde ayer' } });
    const diagnosisInput = screen.getByPlaceholderText('Ingrese el diagnóstico');
    fireEvent.blur(diagnosisInput);
    expect(await screen.findByText('El diagnóstico es obligatorio')).toBeInTheDocument();
    expect(saveBtn).toBeDisabled();

    fireEvent.change(diagnosisInput, { target: { value: 'Gastroenteritis aguda probable' } });
    expect(saveBtn).toBeEnabled();
  });

  it('bloquea «Guardar Atención Clínica» mientras la receta tiene cambios sin guardar', async () => {
    const user = userEvent.setup();
    renderPage();

    await screen.findByRole('button', { name: /Agregar medicamento/i });
    fireEvent.change(screen.getByPlaceholderText('Describa la razón de la cita'), { target: { value: 'Malestar desde ayer' } });
    fireEvent.change(screen.getByPlaceholderText('Ingrese el diagnóstico'), { target: { value: 'Gastroenteritis aguda probable' } });
    expect(screen.getByRole('button', { name: 'Guardar Atención Clínica' })).toBeEnabled();

    fireEvent.change(screen.getByLabelText(/Indicaciones generales/), { target: { value: 'Dieta blanda' } });

    expect(screen.getByRole('button', { name: 'Guardar Atención Clínica' })).toBeDisabled();
    expect(
      screen.getByText('Guarde o descarte los cambios de la receta antes de finalizar la atención'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Descartar' }));
    expect(screen.getByRole('button', { name: 'Guardar Atención Clínica' })).toBeEnabled();
  });

  it('confirma en FinishAttentionDialog, guarda la atención y pasa a la vista finalizada sin salir', async () => {
    const finishedContext = {
      ...baseContext,
      appointmentStatus: 'FINALIZADA',
      clinicalAttention: {
        id: 'att-1',
        reasonForVisit: 'Malestar desde ayer',
        diagnosis: 'Gastroenteritis aguda probable',
        observations: 'Hidratada',
        createdAt: '2026-12-16T10:30:00Z',
        createdAtLabel: '16-12-2026 05:30',
      },
    };
    getContextMock.mockResolvedValueOnce(baseContext).mockResolvedValueOnce(finishedContext);
    registerMock.mockResolvedValueOnce({
      id: 'att-1',
      reasonForVisit: 'Malestar desde ayer',
      diagnosis: 'Gastroenteritis aguda probable',
      observations: 'Hidratada',
      createdAt: '2026-12-16T10:30:00Z',
      createdAtLabel: '16-12-2026 05:30',
    });

    const user = userEvent.setup();
    renderPage();

    await screen.findByRole('heading', { level: 1, name: 'Luna' });
    fireEvent.change(screen.getByPlaceholderText('Describa la razón de la cita'), { target: { value: 'Malestar desde ayer' } });
    fireEvent.change(screen.getByPlaceholderText('Ingrese el diagnóstico'), { target: { value: 'Gastroenteritis aguda probable' } });

    await user.click(screen.getByRole('button', { name: 'Guardar Atención Clínica' }));
    const dialog = screen.getByRole('dialog', { name: '¿Guardar la atención de Luna?' });

    // Seguir editando cierra sin llamar a la API
    await user.click(within(dialog).getByRole('button', { name: 'Seguir editando' }));
    expect(registerMock).not.toHaveBeenCalled();

    // Confirmar el guardado
    await user.click(screen.getByRole('button', { name: 'Guardar Atención Clínica' }));
    const dialog2 = screen.getByRole('dialog', { name: '¿Guardar la atención de Luna?' });
    await user.click(within(dialog2).getByRole('button', { name: 'Guardar atención' }));

    await waitFor(() => expect(registerMock).toHaveBeenCalledTimes(1));
    expect(showToastMock).toHaveBeenCalledWith('Atención clínica registrada exitosamente', 'success');
    expect(await screen.findByText('Registrada el 16-12-2026 05:30')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Corregir' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver historia clínica' })).toHaveAttribute('href', '/pets/p1?tab=historia');
    expect(screen.getByRole('link', { name: 'Volver a citas' })).toHaveAttribute('href', '/appointments/appointments');
  });

  it('muestra directamente la vista finalizada cuando la cita ya tiene atención', async () => {
    getContextMock.mockResolvedValueOnce({
      ...baseContext,
      appointmentStatus: 'FINALIZADA',
      clinicalAttention: {
        id: 'att-1',
        reasonForVisit: 'Control postoperatorio',
        diagnosis: 'Cicatrización adecuada',
        observations: null,
        createdAt: '2026-12-16T10:30:00Z',
        createdAtLabel: '16-12-2026 05:30',
      },
    });
    renderPage();

    expect(await screen.findByText('Cicatrización adecuada')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Corregir' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Guardar Atención Clínica' })).not.toBeInTheDocument();
  });

  it('muestra error de concurrencia 409 del backend al confirmar', async () => {
    registerMock.mockRejectedValueOnce(
      new ApiError('La atención fue modificada por otro usuario. Recargue la información', 409),
    );
    const user = userEvent.setup();
    renderPage();

    await screen.findByRole('heading', { level: 1, name: 'Luna' });
    fireEvent.change(screen.getByPlaceholderText('Describa la razón de la cita'), { target: { value: 'Malestar desde ayer' } });
    fireEvent.change(screen.getByPlaceholderText('Ingrese el diagnóstico'), { target: { value: 'Gastroenteritis aguda probable' } });
    await user.click(screen.getByRole('button', { name: 'Guardar Atención Clínica' }));
    await user.click(screen.getByRole('button', { name: 'Guardar atención' }));

    expect(
      await screen.findByText('La atención fue modificada por otro usuario. Recargue la información'),
    ).toBeInTheDocument();
  });
});
