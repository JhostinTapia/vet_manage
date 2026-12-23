import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../infrastructure/api/http-client';
import type { PrescriptionView } from '../types';
import { PrescriptionModal } from './prescription-modal';
import { PrescriptionSection } from './prescription-section';

const { getMock, saveMock, downloadPdfMock, showToastMock, confirmMock, permissions } = vi.hoisted(() => ({
  getMock: vi.fn(),
  saveMock: vi.fn(),
  downloadPdfMock: vi.fn(),
  showToastMock: vi.fn(),
  confirmMock: vi.fn(),
  permissions: new Set<string>(),
}));

vi.mock('../services/prescriptions-api', () => ({
  prescriptionsApi: { get: getMock, save: saveMock, downloadPdf: downloadPdfMock },
}));
vi.mock('../../../common/components/toast-context', () => ({
  useToast: () => ({ showToast: showToastMock, confirm: confirmMock }),
}));
vi.mock('../../auth/auth-context', () => ({
  useAuth: () => ({
    session: { user: { firstName: 'Valeria', lastName: 'Vet' } },
    hasPermission: (permission: string) => permissions.has(permission),
  }),
}));

const amoxicillin = {
  id: 'it-1',
  position: 0,
  medicationName: 'Amoxicilina',
  presentation: 'Tabletas',
  concentration: '250 mg',
  doseAmount: 1,
  doseUnit: 'TABLET' as const,
  route: 'ORAL' as const,
  frequency: 'Cada 12 horas',
  duration: '7 días',
};

const meloxicam = {
  ...amoxicillin,
  id: 'it-2',
  position: 1,
  medicationName: 'Meloxicam',
  presentation: 'Suspensión oral',
  concentration: null,
  doseAmount: 0.5,
  doseUnit: 'ML' as const,
};

function view(overrides: Partial<PrescriptionView> = {}): PrescriptionView {
  return {
    appointmentId: 'appt-1',
    appointmentStatus: 'EN_CURSO',
    editable: true,
    readOnlyReason: null,
    clinicalAttentionId: null,
    patient: { id: 'p1', name: 'Luna' },
    client: { id: 'c1', name: 'Ana López' },
    prescription: null,
    ...overrides,
  };
}

const saved = (items = [amoxicillin, meloxicam]) => ({
  id: 'rx-1',
  generalIndications: 'Dar con comida',
  observations: null,
  issuedAt: '2026-12-17T15:00:00.000Z',
  issuedAtLabel: '17-12-2026 10:00',
  issuedBy: { id: 'u1', name: 'Valeria Vet' },
  updatedAt: null,
  updatedAtLabel: null,
  updatedBy: null,
  items,
});

function typeInto(label: RegExp, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

async function openAndFillMedication(user: ReturnType<typeof userEvent.setup>, name = 'Amoxicilina') {
  await user.click(await screen.findByRole('button', { name: /Agregar medicamento/i }));
  typeInto(/Nombre del medicamento/, name);
  typeInto(/Presentación/, 'Tabletas');
  typeInto(/^Dosis/, '1');
  await user.selectOptions(screen.getByLabelText(/Unidad de medida/), 'TABLET');
  await user.selectOptions(screen.getByLabelText(/Vía de administración/), 'ORAL');
  typeInto(/Frecuencia/, 'Cada 12 horas');
  typeInto(/Duración del tratamiento/, '7 días');
}

describe('PrescriptionSection y MedicationDialog (HU-34)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    confirmMock.mockResolvedValue(true);
    permissions.clear();
    ['prescriptions:read', 'prescriptions:manage', 'prescriptions:export'].forEach((key) => permissions.add(key));
  });

  it('agrega un medicamento mediante MedicationDialog y muestra fecha de emisión y veterinario (Esc. 2)', async () => {
    getMock.mockResolvedValue(view());
    const onDirtyChange = vi.fn();
    const user = userEvent.setup();
    render(<PrescriptionSection appointmentId="appt-1" onDirtyChange={onDirtyChange} />);

    await screen.findByRole('button', { name: /Agregar medicamento/i });
    expect(screen.getByText('Valeria Vet')).toBeInTheDocument();
    expect(screen.getByText(/^\d{2}-\d{2}-\d{4} \d{2}:\d{2}$/)).toBeInTheDocument();

    await openAndFillMedication(user);
    await user.click(screen.getByRole('button', { name: 'Agregar' }));

    const row = screen.getByRole('listitem', { name: /Amoxicilina/ });
    expect(within(row).getByText('1 tableta(s)')).toBeInTheDocument();
    expect(within(row).getByText('Vía Oral')).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: 'Agregar medicamento' })).not.toBeInTheDocument();
    expect(onDirtyChange).toHaveBeenLastCalledWith(true);
  });

  it('no agrega el medicamento si faltan datos obligatorios y mantiene el modal abierto', async () => {
    getMock.mockResolvedValue(view());
    const user = userEvent.setup();
    render(<PrescriptionSection appointmentId="appt-1" />);

    await user.click(await screen.findByRole('button', { name: /Agregar medicamento/i }));
    await user.click(screen.getByRole('button', { name: 'Agregar' }));

    expect(screen.getByText('El nombre del medicamento es obligatorio')).toBeInTheDocument();
    expect(screen.getByText('Seleccione la vía de administración')).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Agregar medicamento' })).toBeInTheDocument();
  });

  it('cancela MedicationDialog sin modificar la lista', async () => {
    getMock.mockResolvedValue(view());
    const user = userEvent.setup();
    render(<PrescriptionSection appointmentId="appt-1" />);

    await openAndFillMedication(user);
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('dialog', { name: 'Agregar medicamento' })).not.toBeInTheDocument();
    expect(screen.queryByRole('listitem', { name: /Amoxicilina/ })).not.toBeInTheDocument();
  });

  it('guarda la receta completa con indicaciones generales (Esc. 1)', async () => {
    getMock.mockResolvedValue(view());
    saveMock.mockResolvedValue(view({ prescription: saved([amoxicillin]) }));
    const user = userEvent.setup();
    render(<PrescriptionSection appointmentId="appt-1" />);

    await openAndFillMedication(user);
    await user.click(screen.getByRole('button', { name: 'Agregar' }));
    typeInto(/Indicaciones generales/, 'Dar con comida');
    await user.click(screen.getByRole('button', { name: 'Guardar receta médica' }));

    expect(saveMock).toHaveBeenCalledWith('appt-1', {
      generalIndications: 'Dar con comida',
      observations: undefined,
      items: [
        {
          medicationName: 'Amoxicilina',
          presentation: 'Tabletas',
          concentration: null,
          doseAmount: 1,
          doseUnit: 'TABLET',
          route: 'ORAL',
          frequency: 'Cada 12 horas',
          duration: '7 días',
        },
      ],
    });
    expect(showToastMock).toHaveBeenCalledWith('Receta médica guardada exitosamente', 'success');
    expect(await screen.findByText('17-12-2026 10:00')).toBeInTheDocument();
  });

  it('no guarda una receta sin medicamentos', async () => {
    getMock.mockResolvedValue(view());
    const user = userEvent.setup();
    render(<PrescriptionSection appointmentId="appt-1" />);

    await user.click(await screen.findByRole('button', { name: 'Guardar receta médica' }));

    expect(saveMock).not.toHaveBeenCalled();
    expect(showToastMock).toHaveBeenCalledWith('Agregue al menos un medicamento a la receta', 'error');
  });

  it('edita un medicamento en MedicationDialog y refleja los cambios en el listado (Esc. 3 y 5)', async () => {
    getMock.mockResolvedValue(view({ prescription: saved() }));
    const user = userEvent.setup();
    render(<PrescriptionSection appointmentId="appt-1" />);

    await user.click(await screen.findByRole('button', { name: 'Editar Amoxicilina' }));
    expect(screen.getByRole('dialog', { name: 'Editar medicamento' })).toBeInTheDocument();
    expect(screen.getByLabelText(/Nombre del medicamento/)).toHaveValue('Amoxicilina');
    typeInto(/Frecuencia/, 'Cada 8 horas');
    await user.click(screen.getByRole('button', { name: 'Actualizar' }));

    const row = screen.getByRole('listitem', { name: /Amoxicilina/ });
    expect(within(row).getByText('Cada 8 horas')).toBeInTheDocument();
    expect(screen.getByRole('listitem', { name: /Meloxicam/ })).toBeInTheDocument();
  });

  it('retira solo el medicamento elegido tras confirmar (Esc. 6)', async () => {
    getMock.mockResolvedValue(view({ prescription: saved() }));
    const user = userEvent.setup();
    render(<PrescriptionSection appointmentId="appt-1" />);

    await user.click(await screen.findByRole('button', { name: 'Retirar Amoxicilina' }));

    expect(confirmMock).toHaveBeenCalledWith('¿Desea retirar "Amoxicilina" de la receta?', 'Retirar', 'danger');
    await waitFor(() => expect(screen.queryByRole('listitem', { name: /Amoxicilina/ })).not.toBeInTheDocument());
    expect(screen.getByRole('listitem', { name: /Meloxicam/ })).toBeInTheDocument();
  });

  it('conserva el medicamento si se cancela la confirmación', async () => {
    confirmMock.mockResolvedValue(false);
    getMock.mockResolvedValue(view({ prescription: saved() }));
    const user = userEvent.setup();
    render(<PrescriptionSection appointmentId="appt-1" />);

    await user.click(await screen.findByRole('button', { name: 'Retirar Amoxicilina' }));

    expect(screen.getByRole('listitem', { name: /Amoxicilina/ })).toBeInTheDocument();
  });

  it('muestra la receta en solo lectura si la atención está finalizada (Esc. 4)', async () => {
    getMock.mockResolvedValue(
      view({
        appointmentStatus: 'FINALIZADA',
        editable: false,
        readOnlyReason: 'La receta no se puede modificar porque la atención clínica está finalizada',
        prescription: saved(),
      }),
    );
    render(<PrescriptionSection appointmentId="appt-1" />);

    expect(await screen.findByText(/La receta se muestra en modo solo lectura/)).toBeInTheDocument();
    expect(screen.getByRole('listitem', { name: /Amoxicilina/ })).toBeInTheDocument();
    expect(screen.getByText('Dar con comida')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Editar/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Retirar/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Guardar receta médica' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Agregar medicamento/i })).not.toBeInTheDocument();
  });

  it('recarga en solo lectura si la API rechaza el guardado por atención finalizada', async () => {
    const message = 'La receta no se puede modificar porque la atención clínica está finalizada';
    getMock
      .mockResolvedValueOnce(view({ prescription: saved() }))
      .mockResolvedValueOnce(view({ editable: false, readOnlyReason: message, prescription: saved() }));
    saveMock.mockRejectedValue(new ApiError(message, 409, { code: 'PRESCRIPTION_READ_ONLY' }));
    const user = userEvent.setup();
    render(<PrescriptionSection appointmentId="appt-1" />);

    await user.click(await screen.findByRole('button', { name: 'Guardar receta médica' }));

    expect(showToastMock).toHaveBeenCalledWith(message, 'error');
    expect(await screen.findByText(/La receta se muestra en modo solo lectura/)).toBeInTheDocument();
  });

  it('PrescriptionModal pide confirmación antes de cerrar con cambios sin guardar', async () => {
    confirmMock.mockResolvedValue(false);
    getMock.mockResolvedValue(view({ prescription: saved() }));
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(<PrescriptionModal appointmentId="appt-1" onClose={onClose} />);

    await screen.findByLabelText(/Observaciones/);
    typeInto(/Observaciones/, 'Control en 7 días');
    await user.click(screen.getByRole('button', { name: 'Cerrar' }));

    expect(confirmMock).toHaveBeenCalledWith(
      'La receta tiene cambios sin guardar. ¿Desea cerrar sin guardar?',
      'Cerrar sin guardar',
      'danger',
      'Seguir editando',
    );
    expect(onClose).not.toHaveBeenCalled();
  });

  describe('PDF de la receta (HU-36)', () => {
    const finished = (prescription: ReturnType<typeof saved> | null = saved()) =>
      view({ appointmentStatus: 'FINALIZADA', editable: false, readOnlyReason: 'Solo lectura', prescription });

    it('descarga el PDF de la receta guardada (Esc. 1)', async () => {
      getMock.mockResolvedValue(finished());
      downloadPdfMock.mockResolvedValue(new Blob(['%PDF-1.3'], { type: 'application/pdf' }));
      const createObjectURL = vi.fn(() => 'blob:receta');
      Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() });
      const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
      const user = userEvent.setup();
      render(<PrescriptionSection appointmentId="appt-1" />);

      await user.click(await screen.findByRole('button', { name: 'Generar PDF' }));

      await waitFor(() => expect(showToastMock).toHaveBeenCalledWith('Receta médica generada en PDF', 'success'));
      expect(downloadPdfMock).toHaveBeenCalledWith('appt-1');
      expect(createObjectURL).toHaveBeenCalled();
      expect(click.mock.contexts[0]).toMatchObject({ download: 'receta-luna-17122026.pdf', href: 'blob:receta' });
      click.mockRestore();
    });

    it('bloquea el PDF de una receta sin medicamentos con el mensaje exacto (Esc. 2)', async () => {
      getMock.mockResolvedValue(view());
      const user = userEvent.setup();
      render(<PrescriptionSection appointmentId="appt-1" />);

      await user.click(await screen.findByRole('button', { name: 'Generar PDF' }));

      const message = 'La receta debe tener al menos un medicamento y sus instrucciones completas para generar el PDF';
      expect(showToastMock).toHaveBeenCalledWith(message, 'error');
      expect(screen.getByText(message)).toBeInTheDocument();
      expect(downloadPdfMock).not.toHaveBeenCalled();
    });

    it('pide guardar los cambios antes de generar el PDF', async () => {
      getMock.mockResolvedValue(view({ prescription: saved() }));
      const user = userEvent.setup();
      render(<PrescriptionSection appointmentId="appt-1" />);
      await screen.findByRole('listitem', { name: /Amoxicilina/ });

      typeInto(/Indicaciones generales/, 'Reposo');
      await user.click(screen.getByRole('button', { name: 'Generar PDF' }));

      expect(showToastMock).toHaveBeenCalledWith('Guarde los cambios de la receta antes de generar el PDF', 'warning');
      expect(downloadPdfMock).not.toHaveBeenCalled();
    });

    it('muestra el error de la API si rechaza la generación', async () => {
      getMock.mockResolvedValue(finished());
      downloadPdfMock.mockRejectedValue(new ApiError('La cita no existe', 404));
      const user = userEvent.setup();
      render(<PrescriptionSection appointmentId="appt-1" />);

      await user.click(await screen.findByRole('button', { name: 'Generar PDF' }));

      await waitFor(() => expect(showToastMock).toHaveBeenCalledWith('La cita no existe', 'error'));
    });

    it('oculta el botón sin el permiso prescriptions:export', async () => {
      permissions.delete('prescriptions:export');
      getMock.mockResolvedValue(finished());
      render(<PrescriptionSection appointmentId="appt-1" />);

      await screen.findByRole('listitem', { name: /Amoxicilina/ });
      expect(screen.queryByRole('button', { name: 'Generar PDF' })).not.toBeInTheDocument();
    });
  });
});
