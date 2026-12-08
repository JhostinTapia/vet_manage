import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastContext } from '../../../common/components/toast-context';
import { ApiError } from '../../../infrastructure/api/http-client';
import { AuthContext, type AuthContextValue } from '../../auth/auth-context';
import type { SessionProfile } from '../../auth/types';
import { schedulingApi } from '../services/scheduling-api';
import { ratesApi } from './rates-api';
import {
  FORBIDDEN_RATE_MESSAGE,
  INVALID_RATE_MESSAGE,
  REQUIRED_RATE_MESSAGE,
} from './rate-display';
import { RatesPage } from './rates-page';

vi.mock('../services/scheduling-api', () => ({
  schedulingApi: {
    listBranches: vi.fn(),
  },
}));

vi.mock('./rates-api', () => ({
  ratesApi: {
    listServices: vi.fn(),
    list: vi.fn(),
    save: vi.fn(),
    update: vi.fn(),
    history: vi.fn(),
    setStatus: vi.fn(),
    deactivateService: vi.fn(),
    activateService: vi.fn(),
  },
}));

function makeRate(id: string, amount: number, active = true) {
  return {
    id,
    servicioId: 'service-consulta',
    sucursalId: 'branch-loja',
    importe: amount,
    fechaVigencia: '2026-11-20T00:00:00.000Z',
    estado: active,
    servicio: { id: 'service-consulta', nombre: 'Consulta general', estado: true },
    sucursal: { id: 'branch-loja', nombre: 'Loja', estado: true },
  };
}

function renderPage(
  canRead = true,
  canManage = true,
  user: SessionProfile['user'] = {
    id: 'staff',
    firstName: 'Ana',
    lastName: 'Admin',
    email: 'admin@example.test',
    roles: [],
    permissions: [],
  },
) {
  const permissions = canManage
    ? ['rates:read', 'rates:manage']
    : canRead
      ? ['rates:read']
      : [];
  const session = { mustChangePassword: false, user };
  const auth: AuthContextValue = {
    status: 'authenticated',
    session,
    login: vi.fn(async () => session),
    logout: vi.fn(async () => undefined),
    hasPermission: (permission) => permissions.includes(permission),
  };
  return render(
    <ToastContext.Provider value={{ showToast: vi.fn(), dismissToast: vi.fn(), confirm: vi.fn(async () => true) }}>
      <AuthContext.Provider value={auth}><RatesPage /></AuthContext.Provider>
    </ToastContext.Provider>,
  );
}

async function openRegistration(user = userEvent.setup()) {
  await screen.findByRole('cell', { name: 'Consulta general' });
  await user.click(screen.getByRole('button', { name: 'Registrar tarifa' }));
  return screen.getByRole('dialog', { name: 'Registrar tarifa' });
}

async function submitAmount(value: string) {
  renderPage();
  const user = userEvent.setup();
  await openRegistration(user);
  const input = await screen.findByRole('textbox', { name: 'Tarifa USD' });
  await user.type(input, value);
  await user.click(screen.getByRole('button', { name: 'Guardar' }));
  return input;
}

describe('RatesPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    HTMLDialogElement.prototype.showModal ??= function () { this.setAttribute('open', ''); };
    HTMLDialogElement.prototype.close ??= function () { this.removeAttribute('open'); };
    vi.mocked(schedulingApi.listBranches).mockResolvedValue([
      { id: 'branch-loja', nombre: 'Loja', salas: [] },
    ]);
    vi.mocked(ratesApi.listServices).mockResolvedValue([
      { id: 'service-consulta', nombre: 'Consulta general', duracionMaximaMin: 30, estado: true },
    ]);
    vi.mocked(ratesApi.list).mockResolvedValue([]);
  });

  it('CP-025-04 muestra debajo del campo el mensaje exacto para tarifa cero', async () => {
    const input = await submitAmount('0');
    const field = input.closest('label');
    expect(field).not.toBeNull();
    expect(within(field as HTMLElement).getByRole('alert')).toHaveTextContent(INVALID_RATE_MESSAGE);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('inputmode', 'decimal');
  });

  it('CP-025-05 muestra debajo del campo el mensaje exacto para tarifa negativa', async () => {
    const input = await submitAmount('-5.00');
    expect(within(input.closest('label') as HTMLElement).getByRole('alert'))
      .toHaveTextContent(INVALID_RATE_MESSAGE);
  });

  it('CP-025-06 conserva la entrada original para validar el importe', async () => {
    renderPage();
    await openRegistration();
    const input = await screen.findByRole('textbox', { name: 'Tarifa USD' });
    expect(input).toHaveAttribute('type', 'text');
  });

  it('CP-025-06 valida texto inválido mediante la validación del formulario', async () => {
    const input = await submitAmount('abc');
    expect(within(input.closest('label') as HTMLElement).getByRole('alert'))
      .toHaveTextContent(INVALID_RATE_MESSAGE);
  });

  it('CP-025-07 muestra debajo del campo el mensaje exacto para tres decimales', async () => {
    const input = await submitAmount('20.005');
    expect(within(input.closest('label') as HTMLElement).getByRole('alert'))
      .toHaveTextContent(INVALID_RATE_MESSAGE);
  });

  it('CP-025-08 muestra debajo del campo el mensaje exacto para tarifa vacía', async () => {
    vi.mocked(ratesApi.list).mockResolvedValue([makeRate('r', 20)]);
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Editar importe' }));
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    const input = screen.getByLabelText(/Nuevo importe/);
    expect(within(input.closest('label') as HTMLElement).getByRole('alert'))
      .toHaveTextContent(REQUIRED_RATE_MESSAGE);
  });

  it('CP-025-01 registra y muestra la tarifa vigente de USD 20.00', async () => {
    const user = userEvent.setup();
    vi.mocked(ratesApi.save).mockResolvedValue(makeRate('rate-20', 20));
    renderPage();

    const dialog = await openRegistration(user);
    await user.selectOptions(within(dialog).getByRole('combobox', { name: 'Sucursal' }), 'branch-loja');
    await user.selectOptions(within(dialog).getByRole('combobox', { name: 'Servicio' }), 'service-consulta');
    await user.type(within(dialog).getByRole('textbox', { name: 'Tarifa USD' }), '20.00');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(ratesApi.save).toHaveBeenCalledWith({
      servicioId: 'service-consulta',
      sucursalId: 'branch-loja',
      importe: 20,
    });
    const table = await screen.findByRole('table', { name: 'Tarifas' });
    expect(within(table).getByRole('columnheader', { name: 'Sucursal' })).toBeInTheDocument();
    expect(within(table).getByRole('cell', { name: 'USD 20.00' })).toBeInTheDocument();
    expect(within(table).getByRole('cell', { name: 'Activa' })).toBeInTheDocument();
  });

  it('CP-025-02 crea una tarifa vigente nueva sin reemplazar el historial local', async () => {
    const user = userEvent.setup();
    vi.mocked(ratesApi.list).mockResolvedValue([makeRate('rate-20', 20)]);
    vi.mocked(ratesApi.update).mockResolvedValue(makeRate('rate-20', 25));
    renderPage();

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Editar importe' }));
    const dialog = screen.getByRole('dialog', { name: 'Cambiar importe' });
    expect(dialog).toHaveAccessibleDescription('Consulta general · Loja');
    await user.type(within(dialog).getByRole('textbox', { name: /Nuevo importe/ }), '25,00');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(ratesApi.update).toHaveBeenCalledWith('rate-20', 25);
    expect(await screen.findByRole('cell', { name: 'USD 25.00' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Activa' })).toBeInTheDocument();
  });

  it('abre el historial de la fila y conserva los responsables desconocidos', async () => {
    vi.mocked(ratesApi.list).mockResolvedValue([makeRate('r', 20)]);
    vi.mocked(ratesApi.history).mockResolvedValue([{ id: 'h', tipo: 'REGISTRO', importeAnterior: null, importeNuevo: '20', fechaHora: '2026-12-01T14:00:00Z', hasta: null, vigente: true, responsable: null }]);
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: 'Ver historial' }));
    const dialog = screen.getByRole('dialog', { name: 'Historial de tarifa' });
    expect(await within(dialog).findByRole('listitem')).toHaveTextContent('Responsable no registrado');
    expect(ratesApi.history).toHaveBeenCalledWith('r');
  });

  it.each([true, false])('cambia el estado por ID, activa=%s', async estado => {
    vi.mocked(ratesApi.list).mockResolvedValue([makeRate('r', 110, estado)]);
    vi.mocked(ratesApi.setStatus).mockResolvedValue(makeRate('r', 110, !estado));
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: estado ? 'Inactivar tarifa' : 'Reactivar tarifa' }));
    expect(ratesApi.setStatus).toHaveBeenCalledWith('r', !estado);
    expect(await screen.findByRole('cell', { name: !estado ? 'Activa' : 'Inactiva' })).toBeInTheDocument();
  });

  it('permite seleccionar un servicio inactivo y asignarle tarifa sin cambiar su estado', async () => {
    const user = userEvent.setup();
    vi.mocked(ratesApi.listServices).mockResolvedValue([
      { id: 'service-consulta', nombre: 'Consulta general', duracionMaximaMin: 30, estado: true },
      { id: 'service-vacunacion', nombre: 'Vacunación', duracionMaximaMin: 30, estado: false },
    ]);
    vi.mocked(ratesApi.save).mockResolvedValue({
      ...makeRate('rate-vacunacion', 20),
      servicioId: 'service-vacunacion',
      servicio: { id: 'service-vacunacion', nombre: 'Vacunación', estado: false },
    });
    renderPage();

    const dialog = await openRegistration(user);
    await user.selectOptions(within(dialog).getByRole('combobox', { name: 'Sucursal' }), 'branch-loja');
    await user.selectOptions(within(dialog).getByRole('combobox', { name: 'Servicio' }), 'service-vacunacion');
    await user.type(within(dialog).getByRole('textbox', { name: 'Tarifa USD' }), '20.00');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(ratesApi.save).toHaveBeenCalledWith({
      servicioId: 'service-vacunacion',
      sucursalId: 'branch-loja',
      importe: 20,
    });
    const row = screen.getByRole('row', { name: /Vacunación/ });
    expect(within(row).getByRole('cell', { name: 'Activa' })).toBeInTheDocument();
    expect(within(row).getByRole('cell', { name: 'USD 20.00' })).toBeInTheDocument();
  });

  it('CP-025-01 muestra tarifas de todos los servicios y sucursales al cargar desde la API', async () => {
    vi.mocked(schedulingApi.listBranches).mockResolvedValue([
      { id: 'branch-loja', nombre: 'Loja', salas: [] },
      { id: 'branch-centro', nombre: 'Sucursal Centro', salas: [] },
    ]);
    vi.mocked(ratesApi.listServices).mockResolvedValue([
      { id: 'service-consulta', nombre: 'Consulta general', duracionMaximaMin: 30, estado: true },
      { id: 'service-vacunacion', nombre: 'Vacunación', duracionMaximaMin: 30, estado: false },
    ]);
    vi.mocked(ratesApi.list).mockResolvedValue([
      makeRate('rate-consulta', 25),
      {
        ...makeRate('rate-vacunacion', 18, false),
        servicioId: 'service-vacunacion',
        servicio: { id: 'service-vacunacion', nombre: 'Vacunación', estado: false },
      },
    ]);

    renderPage();

    expect(await screen.findAllByRole('cell', { name: 'Consulta general' })).not.toHaveLength(0);
    expect(screen.getAllByRole('cell', { name: 'Vacunación' })).not.toHaveLength(0);
    expect(screen.getAllByRole('cell', { name: 'Loja' })).not.toHaveLength(0);
    expect(screen.getAllByRole('cell', { name: 'Sucursal Centro' })).not.toHaveLength(0);
    expect(screen.getByRole('cell', { name: 'USD 25.00' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'USD 18.00' })).toBeInTheDocument();
  });

  it('CP-025-09 sin rates:manage permite intentar guardar pero oculta acciones del catálogo', async () => {
    renderPage(true, false, {
      id: 'seed-receptionist',
      firstName: 'Lucía',
      lastName: 'Mendoza',
      email: 'recepcion@vetmanage.local',
      roles: [{ name: 'receptionist', displayName: 'Recepcionista' }],
      permissions: ['rates:read'],
    });

    expect(await screen.findByText('Tarifas')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Guardar' })).not.toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Acciones' })).not.toBeInTheDocument();
    expect(ratesApi.update).not.toHaveBeenCalled();
    expect(ratesApi.deactivateService).not.toHaveBeenCalled();
    expect(ratesApi.activateService).not.toHaveBeenCalled();
  });

  it('CP-025-09 muestra el permiso denegado ante un 403 y conserva el catálogo', async () => {
    const user = userEvent.setup();
    vi.mocked(ratesApi.list).mockResolvedValue([makeRate('rate-20', 20)]);
    vi.mocked(ratesApi.update).mockRejectedValue(new ApiError('Forbidden', 403));
    renderPage();

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Editar importe' }));
    const dialog = screen.getByRole('dialog', { name: 'Cambiar importe' });
    expect(dialog).toHaveAccessibleDescription('Consulta general · Loja');
    await user.type(within(dialog).getByRole('textbox', { name: /Nuevo importe/ }), '25,00');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByText(FORBIDDEN_RATE_MESSAGE)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    expect(screen.getByRole('cell', { name: 'USD 20.00' })).toBeInTheDocument();
  });

  it('CP-025-09 bloquea el intento de una recepcionista y conserva el catálogo', async () => {
    vi.mocked(ratesApi.list).mockResolvedValue([makeRate('rate-20', 20)]);
    renderPage(true, false, {
      id: 'receptionist',
      firstName: 'Mary',
      lastName: 'Cano',
      email: 'recep@vetmanage.local',
      roles: [{ name: 'receptionist', displayName: 'Recepcionista' }],
      permissions: ['rates:read'],
    });

    expect(await screen.findByRole('cell', { name: 'USD 20.00' })).toBeInTheDocument();
    expect(ratesApi.save).not.toHaveBeenCalled();
    expect(ratesApi.update).not.toHaveBeenCalled();
  });

  it('pagina el catálogo y vuelve a la primera página al buscar o cambiar el tamaño', async () => {
    const user = userEvent.setup();
    vi.mocked(ratesApi.listServices).mockResolvedValue(
      Array.from({ length: 12 }, (_, index) => ({
        id: `service-${index}`,
        nombre: `Atención ${index + 1}`,
        duracionMaximaMin: 30,
        estado: true,
      })),
    );
    renderPage();

    expect(await screen.findByText('1–10 de 12 resultados')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Siguiente' }));
    expect(screen.getByText('11–12 de 12 resultados')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Siguiente' })).toBeDisabled();
    expect(screen.queryByRole('cell', { name: 'Atención 1' })).not.toBeInTheDocument();

    await user.selectOptions(screen.getByRole('combobox', { name: 'Filas por página' }), '20');
    expect(screen.getByText('1–12 de 12 resultados')).toBeInTheDocument();
    await user.type(screen.getByRole('searchbox', { name: 'Buscar servicio' }), 'atencion 12');
    expect(screen.getByText('1 de 1 resultado')).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: 'Atención 12' })).toBeInTheDocument();
  });

  it('CP-025-09 muestra acceso denegado sin rates:read', () => {
    renderPage(false, false);
    expect(screen.getByRole('alert')).toHaveTextContent(FORBIDDEN_RATE_MESSAGE);
  });
});
