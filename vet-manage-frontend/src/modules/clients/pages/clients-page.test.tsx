import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../../../common/components/toast';
import { ApiError } from '../../../infrastructure/api/http-client';
import { AuthContext, type AuthContextValue } from '../../auth/auth-context';
import { RequirePermission } from '../../auth/components/require-permission';
import { clientsApi } from '../services/clients-api';
import type { ClientListItem, ClientPage, ClientPet, ClientStatus } from '../types';
import { ClientsPage } from './clients-page';

vi.mock('../services/clients-api', () => ({
  clientsApi: {
    list: vi.fn(),
    pets: vi.fn(),
    inactivate: vi.fn(),
    activate: vi.fn(),
    deactivate: vi.fn(),
    update: vi.fn(),
  },
}));

function makeClient(id: string, firstName: string, lastName: string, status: ClientStatus = 'ACTIVE'): ClientListItem {
  return {
    id,
    personId: `p-${id}`,
    identificationType: 'CEDULA',
    identification: `09${id}4321`,
    firstName,
    lastName,
    email: `${id}@example.test`,
    phoneCountryCode: '+593',
    phone: '0991111111',
    address: 'Av. Universitaria 100',
    status,
    roles: [{ name: 'client', displayName: 'Cliente' }],
    createdAt: '2026-11-19T12:00:00.000Z',
  };
}

function makePage(page: number, total: number): ClientPage {
  const size = Math.min(20, Math.max(0, total - (page - 1) * 20));
  return {
    items: Array.from({ length: size }, (_, index) => makeClient(`c${page}${index}`, `Cliente${page}${index}`, `Apellido${page}${index}`)),
    total,
    page,
    pageSize: 20,
    totalPages: Math.ceil(total / 20),
  };
}

function renderPage(overrides: Partial<AuthContextValue> = {}) {
  const auth: AuthContextValue = {
    status: 'authenticated',
    session: null,
    login: vi.fn(async () => ({
      mustChangePassword: false,
      user: { id: 'staff', firstName: 'Ana', lastName: 'Admin', email: 'admin@example.test', roles: [], permissions: [] },
    })),
    logout: vi.fn(async () => undefined),
    hasPermission: () => true,
    ...overrides,
  };

  return render(
    <AuthContext.Provider value={auth}>
      <ToastProvider>
        <MemoryRouter>
          <RequirePermission permission="clients:read">
            <ClientsPage />
          </RequirePermission>
        </MemoryRouter>
      </ToastProvider>
    </AuthContext.Provider>,
  );
}

describe('ClientsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(clientsApi.pets).mockResolvedValue([]);
    vi.mocked(clientsApi.list).mockResolvedValue({
      items: [makeClient('1', 'Ana', 'Aguilar', 'INACTIVE'), makeClient('2', 'Luis', 'Mena')],
      total: 2,
      page: 1,
      pageSize: 20,
      totalPages: 1,
    });
  });

  it('muestra la tabla de cinco columnas sin botones de acción en las filas', async () => {
    renderPage();

    const table = await screen.findByRole('table', { name: 'Clientes' });
    const headers = within(table).getAllByRole('columnheader').map((th) => th.textContent);
    expect(headers).toEqual(['Cliente', 'Identificación', 'Teléfono', 'Estado', 'Acciones']);

    expect(within(table).getByText('Ana Aguilar')).toBeInTheDocument();
    expect(within(table).getByText('1@example.test')).toBeInTheDocument();
    expect(within(table).getByText('Inactivo')).toBeInTheDocument();
    expect(within(table).getByRole('button', { name: 'Ver detalle de Ana Aguilar' })).toBeInTheDocument();
    expect(within(table).queryByRole('button', { name: 'Inactivar' })).not.toBeInTheDocument();
    expect(within(table).queryByRole('button', { name: 'Activar' })).not.toBeInTheDocument();
    expect(within(table).queryByRole('button', { name: /editar/i })).not.toBeInTheDocument();
    expect(screen.getByText('2 clientes')).toBeInTheDocument();
    expect(clientsApi.list).toHaveBeenCalledWith({ page: 1, pageSize: 20 });
  });

  it('busca por cédula y nombre, muestra Limpiar solo cuando hay término y valida 2 caracteres', async () => {
    renderPage();
    await screen.findByText('Ana Aguilar');

    expect(screen.queryByRole('button', { name: 'Limpiar' })).not.toBeInTheDocument();

    const input = screen.getByLabelText('Buscar clientes');
    await userEvent.type(input, 'a');
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Ingrese al menos 2 caracteres para buscar por nombre, o el número de cédula (10 dígitos) o de RUC (13 dígitos)',
    );
    expect(clientsApi.list).toHaveBeenCalledTimes(1);

    await userEvent.clear(input);
    await userEvent.type(input, '0987654321');
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }));
    await waitFor(() => expect(clientsApi.list).toHaveBeenLastCalledWith({ search: '0987654321', page: 1, pageSize: 20 }));

    const clearBtn = screen.getByRole('button', { name: 'Limpiar' });
    await userEvent.click(clearBtn);
    await waitFor(() => expect(clientsApi.list).toHaveBeenLastCalledWith({ search: undefined, page: 1, pageSize: 20 }));
    expect(input).toHaveValue('');
  });

  it('filtra por estado con pestañas segmentadas y reinicia a página 1', async () => {
    renderPage();
    await screen.findByText('Ana Aguilar');

    const tablist = screen.getByRole('tablist', { name: 'Filtrar por estado' });
    expect(within(tablist).getByRole('tab', { name: 'Todos' })).toHaveAttribute('aria-selected', 'true');

    await userEvent.click(within(tablist).getByRole('tab', { name: 'Activos' }));
    await waitFor(() => expect(clientsApi.list).toHaveBeenLastCalledWith({ status: 'ACTIVE', page: 1, pageSize: 20 }));
    expect(within(tablist).getByRole('tab', { name: 'Activos' })).toHaveAttribute('aria-selected', 'true');
  });

  it('conserva la búsqueda al avanzar de página', async () => {
    vi.mocked(clientsApi.list).mockImplementation(async (query = {}) => makePage(query.page ?? 1, 45));
    renderPage();
    await screen.findByText(/Cliente10/);

    await userEvent.type(screen.getByLabelText('Buscar clientes'), 'Pérez');
    await userEvent.click(screen.getByRole('button', { name: 'Buscar' }));
    await screen.findByText(/Cliente10/);
    await userEvent.click(screen.getByRole('button', { name: 'Siguiente' }));

    await waitFor(() => expect(clientsApi.list).toHaveBeenLastCalledWith({ search: 'Pérez', page: 2, pageSize: 20 }));
    expect(await screen.findByText('Página 2 de 3')).toBeInTheDocument();
  });

  it('abre el panel de detalle, carga mascotas y devuelve el foco al botón Ver al cerrar con Esc', async () => {
    const pets: ClientPet[] = [{
      id: 'pet1',
      code: 'PAC-000001',
      name: 'Firulais',
      species: 'Canino',
      breed: 'Labrador',
      status: 'ACTIVE',
    }];
    vi.mocked(clientsApi.pets).mockResolvedValue(pets);
    renderPage();
    const viewBtn = await screen.findByRole('button', { name: 'Ver detalle de Ana Aguilar' });

    await userEvent.click(viewBtn);
    const panel = screen.getByRole('dialog', { name: 'Detalle de Ana Aguilar' });
    expect(within(panel).getByText('Av. Universitaria 100')).toBeInTheDocument();
    expect(await within(panel).findByText('Firulais')).toBeInTheDocument();
    expect(within(panel).getByText('PAC-000001')).toBeInTheDocument();
    expect(within(panel).getByText('Canino · Labrador')).toBeInTheDocument();
    expect(clientsApi.pets).toHaveBeenCalledWith('1');

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(viewBtn).toHaveFocus();
  });

  it('muestra el estado vacío con el mensaje exacto y el enlace de registro según clients:create', async () => {
    vi.mocked(clientsApi.list).mockResolvedValue({ items: [], total: 0, page: 1, pageSize: 20, totalPages: 0 });
    const { unmount } = renderPage();

    expect(await screen.findByText('No se encontraron clientes registrados con el criterio ingresado')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Registrar nuevo cliente' })).toHaveAttribute('href', '/clients/new');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    unmount();

    renderPage({ hasPermission: (permission) => permission === 'clients:read' });
    expect(await screen.findByText('No se encontraron clientes registrados con el criterio ingresado')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Registrar nuevo cliente' })).not.toBeInTheDocument();
  });

  it('niega la vista a un usuario sin clients:read', () => {
    renderPage({ hasPermission: () => false });

    expect(screen.getByText('No tiene permisos para realizar esta acción')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(clientsApi.list).not.toHaveBeenCalled();
  });

  describe('Editar cliente en el panel (HU-02)', () => {
    it('guarda los cambios, vuelve al detalle con datos actualizados y muestra el toast', async () => {
      vi.mocked(clientsApi.update).mockResolvedValue({
        id: '2',
        identificationType: 'CEDULA',
        identification: '0924321',
        firstName: 'Luis Alberto',
        lastName: 'Mena',
        email: '2@example.test',
        phoneCountryCode: '+593',
        phone: '0992222222',
        address: 'Av. Amazonas 123',
        status: 'ACTIVE',
      });
      renderPage();
      await userEvent.click(await screen.findByRole('button', { name: 'Ver detalle de Luis Mena' }));

      const panel = screen.getByRole('dialog', { name: 'Detalle de Luis Mena' });
      await userEvent.click(within(panel).getByRole('button', { name: 'Editar' }));
      await userEvent.clear(within(panel).getByLabelText(/nombres/i));
      await userEvent.type(within(panel).getByLabelText(/nombres/i), 'Luis Alberto');
      await userEvent.clear(within(panel).getByLabelText(/teléfono/i));
      await userEvent.type(within(panel).getByLabelText(/teléfono/i), '0992222222');
      await userEvent.clear(within(panel).getByLabelText(/dirección/i));
      await userEvent.type(within(panel).getByLabelText(/dirección/i), 'Av. Amazonas 123');
      await userEvent.click(within(panel).getByRole('button', { name: 'Guardar Cambios' }));

      await waitFor(() =>
        expect(clientsApi.update).toHaveBeenCalledWith('2', {
          firstName: 'Luis Alberto',
          lastName: 'Mena',
          email: '2@example.test',
          phoneCountryCode: '+593',
          phone: '0992222222',
          address: 'Av. Amazonas 123',
        }),
      );
      expect(await screen.findByRole('status')).toHaveTextContent('Datos actualizados correctamente');
      expect(screen.getByRole('dialog', { name: 'Detalle de Luis Alberto Mena' })).toBeInTheDocument();
      expect(within(screen.getByRole('table', { name: 'Clientes' })).getByText('Luis Alberto Mena')).toBeInTheDocument();
    });

    it('cancela la edición y vuelve al detalle sin llamar a la API', async () => {
      renderPage();
      await userEvent.click(await screen.findByRole('button', { name: 'Ver detalle de Luis Mena' }));

      const panel = screen.getByRole('dialog', { name: 'Detalle de Luis Mena' });
      await userEvent.click(within(panel).getByRole('button', { name: 'Editar' }));
      await userEvent.clear(within(panel).getByLabelText(/nombres/i));
      await userEvent.type(within(panel).getByLabelText(/nombres/i), 'Otro Nombre');
      await userEvent.click(within(panel).getByRole('button', { name: 'Cancelar' }));

      expect(clientsApi.update).not.toHaveBeenCalled();
      expect(within(panel).getByRole('button', { name: 'Editar' })).toBeInTheDocument();
      expect(within(screen.getByRole('table', { name: 'Clientes' })).getByText('Luis Mena')).toBeInTheDocument();
    });
  });

  describe('Inactivar y activar cliente desde el panel (HU-04 / HU-05)', () => {
    it('inactiva un cliente con filtro Todos, mantiene el panel abierto y refleja el nuevo estado', async () => {
      vi.mocked(clientsApi.inactivate).mockResolvedValue({ id: '2', status: 'INACTIVE' });
      renderPage();
      await userEvent.click(await screen.findByRole('button', { name: 'Ver detalle de Luis Mena' }));

      const panel = screen.getByRole('dialog', { name: 'Detalle de Luis Mena' });
      await userEvent.click(within(panel).getByRole('button', { name: 'Inactivar' }));

      const confirmDialog = screen.getByRole('dialog', { name: 'Inactivar cliente' });
      const badges = within(confirmDialog).getAllByText(/^(Activo|Inactivo)$/).map((el) => el.textContent);
      expect(badges).toEqual(['Activo', 'Inactivo']);

      await userEvent.click(within(confirmDialog).getByRole('button', { name: 'Confirmar' }));

      await waitFor(() => expect(clientsApi.inactivate).toHaveBeenCalledWith('2'));
      expect(await screen.findByRole('status')).toHaveTextContent('Cliente inactivado correctamente');
      expect(screen.queryByRole('dialog', { name: 'Inactivar cliente' })).not.toBeInTheDocument();
      // El panel sigue abierto y muestra el nuevo estado Inactivo
      expect(within(panel).getByText('Inactivo')).toBeInTheDocument();
      expect(within(panel).getByRole('button', { name: 'Activar' })).toBeInTheDocument();
      const row = within(screen.getByRole('table', { name: 'Clientes' })).getByText('Luis Mena').closest('tr') as HTMLElement;
      expect(within(row).getByText('Inactivo')).toBeInTheDocument();
    });

    it('activa un cliente con filtro Inactivos, recarga la lista y cierra el panel', async () => {
      vi.mocked(clientsApi.activate).mockResolvedValue({ id: '1', status: 'ACTIVE' });
      renderPage();
      await screen.findByText('Ana Aguilar');

      await userEvent.click(screen.getByRole('tab', { name: 'Inactivos' }));
      await screen.findByText('Ana Aguilar');
      vi.mocked(clientsApi.list).mockClear();

      await userEvent.click(screen.getByRole('button', { name: 'Ver detalle de Ana Aguilar' }));
      const panel = screen.getByRole('dialog', { name: 'Detalle de Ana Aguilar' });
      await userEvent.click(within(panel).getByRole('button', { name: 'Activar' }));

      const confirmDialog = screen.getByRole('dialog', { name: 'Activar cliente' });
      await userEvent.click(within(confirmDialog).getByRole('button', { name: 'Confirmar' }));

      await waitFor(() => expect(clientsApi.list).toHaveBeenCalledWith(expect.objectContaining({ status: 'INACTIVE' })));
      expect(await screen.findByRole('status')).toHaveTextContent('Cliente activado correctamente');
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('muestra error en toast si falla la activación y mantiene el cliente inactivo', async () => {
      vi.mocked(clientsApi.activate).mockRejectedValue(
        new ApiError('No se puede activar un cliente dado de baja', 400, { code: 'CLIENT_STATUS_DEACTIVATED' }),
      );
      renderPage();
      await userEvent.click(await screen.findByRole('button', { name: 'Ver detalle de Ana Aguilar' }));

      await userEvent.click(screen.getByRole('button', { name: 'Activar' }));
      await userEvent.click(within(screen.getByRole('dialog', { name: 'Activar cliente' })).getByRole('button', { name: 'Confirmar' }));

      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent('No se puede activar un cliente dado de baja');
      expect(alert.closest('.toast')).not.toBeNull();
      expect(screen.queryByRole('dialog', { name: 'Activar cliente' })).not.toBeInTheDocument();
    });
  });

  describe('Dar de baja un cliente desde el panel (HU-03)', () => {
    it('da de baja con motivo, recarga la lista, muestra los datos de baja y oculta acciones', async () => {
      const active = makeClient('a1', 'Ana', 'Activa', 'ACTIVE');
      vi.mocked(clientsApi.list)
        .mockResolvedValueOnce({ items: [active], total: 1, page: 1, pageSize: 20, totalPages: 1 })
        .mockResolvedValueOnce({
          items: [{
            ...active,
            status: 'DEACTIVATED',
            deactivatedAt: '2026-11-24T15:00:00.000Z',
            deactivationReason: 'Se mudó',
            deactivatedBy: 'Gabriel Gerente',
          }],
          total: 1,
          page: 1,
          pageSize: 20,
          totalPages: 1,
        });
      vi.mocked(clientsApi.deactivate).mockResolvedValue({
        id: 'a1',
        status: 'DEACTIVATED',
        deactivatedAt: '2026-11-24T15:00:00.000Z',
        deactivationReason: 'Se mudó',
      });

      renderPage();
      await userEvent.click(await screen.findByRole('button', { name: 'Ver detalle de Ana Activa' }));

      const panel = screen.getByRole('dialog', { name: 'Detalle de Ana Activa' });
      await userEvent.click(within(panel).getByRole('button', { name: 'Dar de baja' }));

      const dialog = screen.getByRole('dialog', { name: 'Dar de baja cliente' });
      await userEvent.type(within(dialog).getByLabelText(/motivo de la baja/i), 'Se mudó');
      await userEvent.click(within(dialog).getByRole('button', { name: 'Confirmar baja' }));

      await waitFor(() => expect(clientsApi.deactivate).toHaveBeenCalledWith('a1', 'Se mudó'));
      expect(await screen.findByText('Cliente dado de baja correctamente')).toBeInTheDocument();
      expect(screen.queryByRole('dialog', { name: 'Dar de baja cliente' })).not.toBeInTheDocument();

      const data = await within(panel).findByLabelText('Datos de la baja');
      expect(data).toHaveTextContent('Gabriel Gerente');
      expect(data).toHaveTextContent('Se mudó');
      expect(within(panel).queryByRole('button', { name: 'Dar de baja' })).not.toBeInTheDocument();
      expect(within(panel).queryByRole('button', { name: 'Editar' })).not.toBeInTheDocument();
    });

    it('si la API rechaza la baja, el diálogo muestra el error y sigue abierto', async () => {
      vi.mocked(clientsApi.list).mockResolvedValue({
        items: [makeClient('a1', 'Ana', 'Activa', 'ACTIVE')],
        total: 1,
        page: 1,
        pageSize: 20,
        totalPages: 1,
      });
      vi.mocked(clientsApi.deactivate).mockRejectedValue(new ApiError('El cliente está desactivado', 409));

      renderPage();
      await userEvent.click(await screen.findByRole('button', { name: 'Ver detalle de Ana Activa' }));
      await userEvent.click(screen.getByRole('button', { name: 'Dar de baja' }));

      const dialog = screen.getByRole('dialog', { name: 'Dar de baja cliente' });
      await userEvent.type(within(dialog).getByLabelText(/motivo de la baja/i), 'Motivo');
      await userEvent.click(within(dialog).getByRole('button', { name: 'Confirmar baja' }));

      expect(await within(dialog).findByRole('alert')).toHaveTextContent('El cliente está desactivado');
      expect(clientsApi.list).toHaveBeenCalledTimes(1);
    });
  });
});
