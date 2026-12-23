import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../../../infrastructure/api/http-client';
import { clientsApi } from '../services/clients-api';
import type { ClientListItem, ClientPet, UpdateClientInput } from '../types';
import { ClientDetailPanel, type ClientDetailPermissions } from './client-detail-panel';

vi.mock('../services/clients-api', () => ({
  clientsApi: {
    pets: vi.fn(),
  },
}));

const baseClient = (overrides: Partial<ClientListItem> = {}): ClientListItem => ({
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

const allPermissions: ClientDetailPermissions = {
  canUpdate: true,
  canInactivate: true,
  canActivate: true,
  canDeactivate: true,
};

function setup(options: {
  client?: Partial<ClientListItem>;
  permissions?: Partial<ClientDetailPermissions>;
  onEdit?: (clientId: string, input: UpdateClientInput) => Promise<void>;
  onStatusChange?: (client: ClientListItem, target: 'ACTIVE' | 'INACTIVE') => void;
  onDeactivate?: (client: ClientListItem) => void;
  onClose?: () => void;
} = {}) {
  const onEdit = options.onEdit ?? vi.fn(async () => undefined);
  const onStatusChange = options.onStatusChange ?? vi.fn();
  const onDeactivate = options.onDeactivate ?? vi.fn();
  const onClose = options.onClose ?? vi.fn();

  render(
    <ClientDetailPanel
      client={baseClient(options.client)}
      permissions={{ ...allPermissions, ...options.permissions }}
      onEdit={onEdit}
      onStatusChange={onStatusChange}
      onDeactivate={onDeactivate}
      onClose={onClose}
    />,
  );

  return { onEdit, onStatusChange, onDeactivate, onClose };
}

describe('ClientDetailPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(clientsApi.pets).mockResolvedValue([]);
  });

  it('muestra cabecera, datos de contacto y estado vacío de mascotas', async () => {
    setup();

    expect(screen.getByRole('heading', { name: 'Carlos Pérez' })).toBeInTheDocument();
    expect(screen.getByText('Activo')).toBeInTheDocument();
    expect(screen.getByText('cperez@correo.com')).toBeInTheDocument();
    expect(screen.getByText('+593 0991111111')).toBeInTheDocument();
    expect(screen.getByText('Av. Amazonas 123')).toBeInTheDocument();
    expect(await screen.findByText('Sin mascotas vinculadas')).toBeInTheDocument();
    expect(clientsApi.pets).toHaveBeenCalledWith('c1');
  });

  it('muestra estado de carga, lista de mascotas y error al consultar mascotas', async () => {
    let resolvePets: (pets: ClientPet[]) => void = () => undefined;
    vi.mocked(clientsApi.pets).mockImplementationOnce(() => new Promise((resolve) => { resolvePets = resolve; }));

    setup();
    expect(screen.getByText('Cargando mascotas…')).toBeInTheDocument();

    resolvePets([
      { id: 'pet1', code: 'PAC-000001', name: 'Luna', species: 'Canino', breed: 'Labrador', status: 'ACTIVE' },
      { id: 'pet2', code: 'PAC-000002', name: 'Milo', species: 'Felino', breed: 'Siamés', status: 'ACTIVE' },
    ]);

    expect(await screen.findByText('Luna')).toBeInTheDocument();
    expect(screen.getByText('PAC-000001')).toBeInTheDocument();
    expect(screen.getByText('Canino · Labrador')).toBeInTheDocument();
    expect(screen.getByText('Milo')).toBeInTheDocument();
  });

  it('muestra el error si falla la carga de mascotas', async () => {
    vi.mocked(clientsApi.pets).mockRejectedValueOnce(new Error('No se pudieron cargar las mascotas.'));
    setup();

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudieron cargar las mascotas.');
  });

  it('muestra los datos de baja y oculta todas las acciones cuando el cliente está DEACTIVATED', async () => {
    setup({
      client: {
        status: 'DEACTIVATED',
        deactivatedAt: '2026-11-24T15:00:00.000Z',
        deactivatedBy: 'Dra. Ana Torres',
        deactivationReason: 'Se mudó de ciudad',
      },
    });

    const data = screen.getByLabelText('Datos de la baja');
    expect(data).toHaveTextContent('Dra. Ana Torres');
    expect(data).toHaveTextContent('Se mudó de ciudad');
    expect(screen.queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Inactivar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Activar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Dar de baja' })).not.toBeInTheDocument();
    await screen.findByText('Sin mascotas vinculadas');
  });

  it('muestra Editar, Inactivar y Dar de baja para un cliente ACTIVE con todos los permisos', async () => {
    const { onStatusChange, onDeactivate } = setup({ client: { status: 'ACTIVE' } });

    expect(screen.getByRole('button', { name: 'Editar' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Inactivar' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Activar' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Dar de baja' })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Inactivar' }));
    expect(onStatusChange).toHaveBeenCalledWith(expect.objectContaining({ id: 'c1' }), 'INACTIVE');

    await userEvent.click(screen.getByRole('button', { name: 'Dar de baja' }));
    expect(onDeactivate).toHaveBeenCalledWith(expect.objectContaining({ id: 'c1' }));
  });

  it('muestra Activar y oculta Inactivar para un cliente INACTIVE', async () => {
    const { onStatusChange } = setup({ client: { status: 'INACTIVE' } });

    expect(screen.getByRole('button', { name: 'Activar' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Inactivar' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Activar' }));
    expect(onStatusChange).toHaveBeenCalledWith(expect.objectContaining({ id: 'c1' }), 'ACTIVE');
  });

  it('respeta cada permiso individual en el pie del panel', async () => {
    setup({
      client: { status: 'ACTIVE' },
      permissions: { canUpdate: false, canInactivate: false, canActivate: false, canDeactivate: false },
    });

    expect(screen.queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Inactivar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Activar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Dar de baja' })).not.toBeInTheDocument();
    await screen.findByText('Sin mascotas vinculadas');
  });

  describe('Edición dentro del panel (HU-02)', () => {
    it('precarga los datos actuales y bloquea tipo y número de identificación', async () => {
      setup();
      await userEvent.click(screen.getByRole('button', { name: 'Editar' }));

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

    it('bloquea el correo de un cliente que también es personal', async () => {
      setup({
        client: { roles: [{ name: 'client', displayName: 'Cliente' }, { name: 'manager', displayName: 'Gerente' }] },
      });
      await userEvent.click(screen.getByRole('button', { name: 'Editar' }));

      expect(screen.getByLabelText(/correo electrónico/i)).toBeDisabled();
      expect(screen.getByText(/solo el Administrador puede cambiar su correo/i)).toBeInTheDocument();
    });

    it('impide guardar con obligatorios vacíos y los resalta', async () => {
      const { onEdit } = setup();
      await userEvent.click(screen.getByRole('button', { name: 'Editar' }));

      await userEvent.clear(screen.getByLabelText(/nombres/i));
      await userEvent.clear(screen.getByLabelText(/teléfono/i));
      await userEvent.click(screen.getByRole('button', { name: 'Guardar Cambios' }));

      expect(screen.getByRole('alert')).toHaveTextContent('Por favor, complete todos los campos obligatorios');
      expect(screen.getByLabelText(/nombres/i)).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByLabelText(/teléfono/i)).toHaveAttribute('aria-invalid', 'true');
      expect(onEdit).not.toHaveBeenCalled();
    });

    it('rechaza correo inválido, teléfono corto, nombres de 2 caracteres y dirección vacía', async () => {
      const { onEdit } = setup();
      await userEvent.click(screen.getByRole('button', { name: 'Editar' }));

      await userEvent.clear(screen.getByLabelText(/correo electrónico/i));
      await userEvent.type(screen.getByLabelText(/correo electrónico/i), 'carlos@');
      await userEvent.click(screen.getByRole('button', { name: 'Guardar Cambios' }));
      expect(screen.getByRole('alert')).toHaveTextContent('Por favor, ingrese un correo electrónico válido');

      await userEvent.clear(screen.getByLabelText(/correo electrónico/i));
      await userEvent.type(screen.getByLabelText(/correo electrónico/i), 'cperez@correo.com');
      await userEvent.clear(screen.getByLabelText(/teléfono/i));
      await userEvent.type(screen.getByLabelText(/teléfono/i), '099123');
      await userEvent.click(screen.getByRole('button', { name: 'Guardar Cambios' }));
      expect(screen.getByRole('alert')).toHaveTextContent('Por favor, ingrese un teléfono de contacto válido');

      await userEvent.clear(screen.getByLabelText(/teléfono/i));
      await userEvent.type(screen.getByLabelText(/teléfono/i), '0991111111');
      await userEvent.clear(screen.getByLabelText(/nombres/i));
      await userEvent.type(screen.getByLabelText(/nombres/i), 'Al');
      await userEvent.click(screen.getByRole('button', { name: 'Guardar Cambios' }));
      expect(screen.getByRole('alert')).toHaveTextContent('El primer nombre y el primer apellido deben tener entre 3 y 100 caracteres');

      await userEvent.clear(screen.getByLabelText(/nombres/i));
      await userEvent.type(screen.getByLabelText(/nombres/i), 'Carlos');
      await userEvent.clear(screen.getByLabelText(/dirección/i));
      await userEvent.click(screen.getByRole('button', { name: 'Guardar Cambios' }));
      expect(screen.getByRole('alert')).toHaveTextContent('La dirección es obligatoria');
      expect(onEdit).not.toHaveBeenCalled();
    });

    it('envía los datos editados sin identificación y vuelve al detalle al guardar', async () => {
      const { onEdit } = setup();
      await userEvent.click(screen.getByRole('button', { name: 'Editar' }));

      await userEvent.clear(screen.getByLabelText('Código de país'));
      await userEvent.type(screen.getByLabelText('Código de país'), '57');
      await userEvent.clear(screen.getByLabelText(/teléfono/i));
      await userEvent.type(screen.getByLabelText(/teléfono/i), '3001234567');
      await userEvent.click(screen.getByRole('button', { name: 'Guardar Cambios' }));

      await waitFor(() =>
        expect(onEdit).toHaveBeenCalledWith('c1', {
          firstName: 'Carlos',
          lastName: 'Pérez',
          email: 'cperez@correo.com',
          phoneCountryCode: '+57',
          phone: '3001234567',
          address: 'Av. Amazonas 123',
        }),
      );
      expect(screen.getByRole('button', { name: 'Editar' })).toBeInTheDocument();
    });

    it('deshabilita los botones mientras guarda', async () => {
      let finish: () => void = () => undefined;
      const pending = new Promise<void>((resolve) => { finish = resolve; });
      setup({ onEdit: vi.fn(() => pending) });

      await userEvent.click(screen.getByRole('button', { name: 'Editar' }));
      await userEvent.click(screen.getByRole('button', { name: 'Guardar Cambios' }));

      expect(screen.getByRole('button', { name: 'Guardando…' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Cerrar' })).toBeDisabled();
      finish();
      await waitFor(() => expect(screen.getByRole('button', { name: 'Editar' })).toBeInTheDocument());
    });

    it('muestra el error de la API en el campo del correo', async () => {
      const onEdit = vi.fn(async () => {
        throw new ApiError('El correo de este cliente también es el de su cuenta del personal', 409, {
          code: 'CLIENT_EMAIL_LOCKED',
          errors: ['email'],
        });
      });
      setup({ onEdit });

      await userEvent.click(screen.getByRole('button', { name: 'Editar' }));
      await userEvent.click(screen.getByRole('button', { name: 'Guardar Cambios' }));

      expect(await screen.findByRole('alert')).toHaveTextContent('El correo de este cliente también es el de su cuenta del personal');
      expect(screen.getByLabelText(/correo electrónico/i)).toHaveAttribute('aria-invalid', 'true');
      expect(screen.getByRole('button', { name: 'Guardar Cambios' })).toBeEnabled();
    });

    it('Cancelar vuelve al detalle sin llamar a la API', async () => {
      const { onEdit } = setup();
      await userEvent.click(screen.getByRole('button', { name: 'Editar' }));

      await userEvent.clear(screen.getByLabelText(/nombres/i));
      await userEvent.type(screen.getByLabelText(/nombres/i), 'Otro');
      await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

      expect(onEdit).not.toHaveBeenCalled();
      expect(screen.getByRole('button', { name: 'Editar' })).toBeInTheDocument();
    });
  });
});
