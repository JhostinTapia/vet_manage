import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastContext } from '../../../common/components/toast-context';
import { clientsApi } from '../services/clients-api';
import type { RegisteredClient } from '../types';
import { ClientRegisterPage } from './client-register-page';

vi.mock('../services/clients-api', () => ({
  clientsApi: {
    assignableRoles: vi.fn(),
    register: vi.fn(),
  },
}));

const showToast = vi.fn();
const registeredClient: RegisteredClient = {
  id: 'c1',
  personId: 'p1',
  identificationType: 'CEDULA',
  identification: '1710034065',
  firstName: 'María',
  lastName: 'López',
  email: 'maria@clinica.com',
  phoneCountryCode: '+593',
  phone: '0991234567',
  address: null,
  status: 'ACTIVE',
  roles: [{ name: 'client', displayName: 'Cliente' }],
  existingPerson: false,
  passwordAssigned: true,
  credentialsSent: true,
};

function renderPage() {
  return render(
    <ToastContext.Provider value={{ showToast, dismissToast: vi.fn(), confirm: vi.fn(async () => true) }}>
      <MemoryRouter>
        <ClientRegisterPage />
      </MemoryRouter>
    </ToastContext.Provider>,
  );
}

async function fillValidForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/Número de Cédula/), '1710034065');
  await user.type(screen.getByLabelText(/Teléfono/), '0991234567');
  await user.type(screen.getByLabelText(/Nombres/), 'María');
  await user.type(screen.getByLabelText(/Apellidos/), 'López');
  await user.type(screen.getByLabelText(/Correo electrónico/), 'maria@clinica.com');
  await user.type(screen.getByLabelText(/Dirección/), 'Av. Amazonas 123');
}

describe('ClientRegisterPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(clientsApi.assignableRoles).mockResolvedValue([
      { name: 'client', displayName: 'Cliente', description: 'Dueño del paciente' },
    ]);
    vi.mocked(clientsApi.register).mockResolvedValue(registeredClient);
  });

  it('marca como obligatorios el teléfono y la dirección, con +593 por defecto', () => {
    renderPage();

    expect(screen.getByText('Teléfono').closest('label')).toHaveTextContent('*');
    expect(screen.getByLabelText(/Dirección/).closest('label')).toHaveTextContent('*');
    expect(screen.getByLabelText(/Dirección/).closest('label')).not.toHaveTextContent('Opcional');
    expect(screen.getByLabelText('Código de país')).toHaveValue('+593');
    expect(screen.getByLabelText(/Tipo de identificación/)).toHaveValue('CEDULA');
  });

  it('solo deja escribir números en el teléfono', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.type(screen.getByLabelText(/Teléfono/), '09a9b1-23 4567xyz');

    expect(screen.getByLabelText(/Teléfono/)).toHaveValue('0991234567');
  });

  it('resalta todos los obligatorios vacíos con el mensaje de la HU', async () => {
    const user = userEvent.setup();
    renderPage();

    await user.click(screen.getByRole('button', { name: 'Guardar cliente' }));

    expect(showToast).toHaveBeenCalledWith('Por favor, complete todos los campos obligatorios', 'error');
    for (const label of [/Número de Cédula/, /Nombres/, /Apellidos/, /Correo electrónico/, /Teléfono/, /Dirección/]) {
      expect(screen.getByLabelText(label)).toHaveAttribute('aria-invalid', 'true');
    }
    expect(clientsApi.register).not.toHaveBeenCalled();
  });

  it.each(['099123', '09912'])('resalta el teléfono inválido %s y muestra el mensaje de la HU', async (phone) => {
    const user = userEvent.setup();
    renderPage();

    await fillValidForm(user);
    await user.clear(screen.getByLabelText(/Teléfono/));
    await user.type(screen.getByLabelText(/Teléfono/), phone);
    await user.click(screen.getByRole('button', { name: 'Guardar cliente' }));

    await waitFor(() => expect(screen.getByLabelText(/Teléfono/)).toHaveAttribute('aria-invalid', 'true'));
    expect(screen.getByText('Por favor, ingrese un teléfono de contacto válido')).toBeInTheDocument();
    expect(showToast).toHaveBeenCalledWith('Por favor, ingrese un teléfono de contacto válido', 'error');
    expect(clientsApi.register).not.toHaveBeenCalled();
  });

  it('valida el RUC al elegir ese tipo de identificación', async () => {
    const user = userEvent.setup();
    renderPage();

    await fillValidForm(user);
    await user.selectOptions(screen.getByLabelText(/Tipo de identificación/), 'RUC');
    expect(screen.getByLabelText(/Número de RUC/)).toHaveValue('');
    await user.type(screen.getByLabelText(/Número de RUC/), '1710034065000');
    await user.click(screen.getByRole('button', { name: 'Guardar cliente' }));

    expect(showToast).toHaveBeenCalledWith('Número de RUC no válido', 'error');
    expect(clientsApi.register).not.toHaveBeenCalled();
  });

  it('rechaza un nombre de 2 caracteres (CP-178)', async () => {
    const user = userEvent.setup();
    renderPage();

    await fillValidForm(user);
    await user.clear(screen.getByLabelText(/Nombres/));
    await user.type(screen.getByLabelText(/Nombres/), 'Al');
    await user.click(screen.getByRole('button', { name: 'Guardar cliente' }));

    expect(showToast).toHaveBeenCalledWith('El primer nombre y el primer apellido deben tener entre 3 y 100 caracteres', 'error');
    expect(clientsApi.register).not.toHaveBeenCalled();
  });

  it('muestra el mensaje de éxito exacto tras registrar un RUC con otro código de país', async () => {
    const user = userEvent.setup();
    renderPage();

    await fillValidForm(user);
    await user.selectOptions(screen.getByLabelText(/Tipo de identificación/), 'RUC');
    await user.type(screen.getByLabelText(/Número de RUC/), '1790011674001');
    await user.clear(screen.getByLabelText('Código de país'));
    await user.type(screen.getByLabelText('Código de país'), '57');
    await user.click(screen.getByRole('button', { name: 'Guardar cliente' }));

    await waitFor(() => expect(clientsApi.register).toHaveBeenCalledWith({
      identificationType: 'RUC',
      identification: '1790011674001',
      firstName: 'María',
      lastName: 'López',
      email: 'maria@clinica.com',
      phoneCountryCode: '+57',
      phone: '0991234567',
      address: 'Av. Amazonas 123',
      roles: ['client'],
    }));
    expect(showToast).toHaveBeenCalledWith('Cliente registrado exitosamente', 'success');
  });
});
