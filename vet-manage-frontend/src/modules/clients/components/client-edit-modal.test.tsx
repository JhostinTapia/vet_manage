import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../infrastructure/api/http-client';
import type { ClientListItem, UpdateClientInput } from '../types';
import { ClientEditModal } from './client-edit-modal';

const client = (overrides: Partial<ClientListItem> = {}): ClientListItem => ({
  id: 'c1',
  personId: 'p1',
  identificationType: 'CEDULA',
  identification: '1710034065',
  firstName: 'Carlos',
  lastName: 'Pérez',
  email: 'cperez@correo.com',
  phoneCountryCode: '+593',
  phone: '0991111111',
  address: 'Av. Amazonas 123',
  status: 'ACTIVE',
  roles: [{ name: 'client', displayName: 'Cliente' }],
  createdAt: '2026-11-19T12:00:00.000Z',
  ...overrides,
});

function setup(overrides: Partial<ClientListItem> = {}, onSubmit: (input: UpdateClientInput) => Promise<void> = vi.fn(async () => undefined)) {
  const onCancel = vi.fn();
  render(<ClientEditModal client={client(overrides)} onSubmit={onSubmit} onCancel={onCancel} />);
  return { onSubmit, onCancel };
}

describe('ClientEditModal', () => {
  it('precarga los datos actuales y bloquea el tipo y el número de identificación', () => {
    setup();

    expect(screen.getByLabelText(/tipo de identificación/i)).toHaveValue('Cédula');
    expect(screen.getByLabelText(/tipo de identificación/i)).toBeDisabled();
    expect(screen.getByLabelText(/número de identificación/i)).toHaveValue('1710034065');
    expect(screen.getByLabelText(/número de identificación/i)).toBeDisabled();
    expect(screen.getByLabelText(/nombres/i)).toHaveValue('Carlos');
    expect(screen.getByLabelText('Código de país')).toHaveValue('+593');
    expect(screen.getByLabelText(/teléfono/i)).toHaveValue('0991111111');
    expect(screen.getByLabelText(/dirección/i)).toHaveValue('Av. Amazonas 123');
    expect(screen.getByLabelText(/correo electrónico/i)).toBeEnabled();
  });

  it('bloquea el correo de un cliente que también es personal', () => {
    setup({ roles: [{ name: 'client', displayName: 'Cliente' }, { name: 'manager', displayName: 'Gerente' }] });

    expect(screen.getByLabelText(/correo electrónico/i)).toBeDisabled();
    expect(screen.getByText(/solo el Administrador puede cambiar su correo/i)).toBeInTheDocument();
  });

  it('impide guardar con obligatorios vacíos y los resalta', async () => {
    const { onSubmit } = setup();

    await userEvent.clear(screen.getByLabelText(/nombres/i));
    await userEvent.clear(screen.getByLabelText(/teléfono/i));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar Cambios' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Por favor, complete todos los campos obligatorios');
    expect(screen.getByLabelText(/nombres/i)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText(/teléfono/i)).toHaveAttribute('aria-invalid', 'true');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('rechaza un correo con formato inválido sin llamar a la API', async () => {
    const { onSubmit } = setup();

    await userEvent.clear(screen.getByLabelText(/correo electrónico/i));
    await userEvent.type(screen.getByLabelText(/correo electrónico/i), 'carlos@');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar Cambios' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Por favor, ingrese un correo electrónico válido');
    expect(screen.getByLabelText(/correo electrónico/i)).toHaveAttribute('aria-invalid', 'true');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('solo deja escribir números en el teléfono', async () => {
    setup();

    await userEvent.clear(screen.getByLabelText(/teléfono/i));
    await userEvent.type(screen.getByLabelText(/teléfono/i), '09a9b2-22 2222xyz');

    expect(screen.getByLabelText(/teléfono/i)).toHaveValue('0992222222');
  });

  it('rechaza un teléfono de menos de 7 dígitos con el mensaje de la HU', async () => {
    const { onSubmit } = setup();

    await userEvent.clear(screen.getByLabelText(/teléfono/i));
    await userEvent.type(screen.getByLabelText(/teléfono/i), '099123');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar Cambios' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Por favor, ingrese un teléfono de contacto válido');
    expect(screen.getByLabelText(/teléfono/i)).toHaveAttribute('aria-invalid', 'true');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it.each([['nombres', 'Al'], ['apellidos', 'Li']])('rechaza %s de 2 caracteres (CP-178)', async (label, value) => {
    const { onSubmit } = setup();

    await userEvent.clear(screen.getByLabelText(new RegExp(label, 'i')));
    await userEvent.type(screen.getByLabelText(new RegExp(label, 'i')), value);
    await userEvent.click(screen.getByRole('button', { name: 'Guardar Cambios' }));

    expect(screen.getByRole('alert')).toHaveTextContent('El primer nombre y el primer apellido deben tener entre 3 y 100 caracteres');
    expect(screen.getByLabelText(new RegExp(label, 'i'))).toHaveAttribute('aria-invalid', 'true');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('exige la dirección con el mensaje de la HU', async () => {
    const { onSubmit } = setup();

    await userEvent.clear(screen.getByLabelText(/dirección/i));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar Cambios' }));

    expect(screen.getByRole('alert')).toHaveTextContent('La dirección es obligatoria');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('envía el código de país editado y no envía la identificación', async () => {
    const { onSubmit } = setup();

    await userEvent.clear(screen.getByLabelText('Código de país'));
    await userEvent.type(screen.getByLabelText('Código de país'), '57');
    await userEvent.clear(screen.getByLabelText(/teléfono/i));
    await userEvent.type(screen.getByLabelText(/teléfono/i), '3001234567');
    await userEvent.click(screen.getByRole('button', { name: 'Guardar Cambios' }));

    expect(onSubmit).toHaveBeenCalledWith({
      firstName: 'Carlos', lastName: 'Pérez', email: 'cperez@correo.com', phoneCountryCode: '+57', phone: '3001234567',
      address: 'Av. Amazonas 123',
    });
  });

  it('deshabilita los botones mientras guarda', async () => {
    let finish: () => void = () => undefined;
    const pending = new Promise<void>((resolve) => { finish = resolve; });
    setup({}, vi.fn(() => pending));

    await userEvent.click(screen.getByRole('button', { name: 'Guardar Cambios' }));

    expect(screen.getByRole('button', { name: 'Guardando…' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
    finish();
  });

  it('muestra el rechazo de la API en el campo del correo', async () => {
    const onSubmit = vi.fn(async () => {
      throw new ApiError('El correo de este cliente también es el de su cuenta del personal', 409, {
        code: 'CLIENT_EMAIL_LOCKED', errors: ['email'],
      });
    });
    setup({}, onSubmit);

    await userEvent.click(screen.getByRole('button', { name: 'Guardar Cambios' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('El correo de este cliente también es el de su cuenta del personal');
    expect(screen.getByLabelText(/correo electrónico/i)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('button', { name: 'Guardar Cambios' })).toBeEnabled();
  });

  it('cancela con el botón y con Escape', async () => {
    const { onCancel } = setup();

    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    await userEvent.keyboard('{Escape}');

    expect(onCancel).toHaveBeenCalledTimes(2);
  });
});
