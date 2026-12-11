import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastContext } from '../../../common/components/toast-context';
import { clinicServicesApi } from './clinic-services-api';
import { ClinicServicesPage, NO_RESULTS_MESSAGE } from './clinic-services-page';
import type { ClinicServiceCatalogItem } from './types';

let permissions = new Set<string>();
vi.mock('../../auth/auth-context', () => ({ useAuth: () => ({ hasPermission: (key: string) => permissions.has(key) }) }));
vi.mock('./clinic-services-api', () => ({ clinicServicesApi: { list: vi.fn(), inactivate: vi.fn(), reactivate: vi.fn() } }));

const showToast = vi.fn();
const confirm = vi.fn(async () => true); // no se usa: el estado se confirma en el modal propio

const MANAGER = ['services:read', 'services:manage'];
const RECEPTIONIST = ['services:read'];

const service = (
  nombre: string,
  estado: boolean,
  sucursalesConTarifa: ClinicServiceCatalogItem['sucursalesConTarifa'] = [],
): ClinicServiceCatalogItem => ({
  id: nombre,
  nombre,
  descripcion: `Descripción de ${nombre}`,
  duracionMaximaMin: 30,
  estado,
  sucursalesConTarifa,
});

const CATALOG = [
  service('Cirugía menor', true),
  service('Consulta general', true, [
    { id: 'loja', nombre: 'Loja', importe: '20.00' },
    { id: 'vil', nombre: 'Vilcabamba', importe: '18.50' },
  ]),
  service('Emergencia', false, [{ id: 'loja', nombre: 'Loja', importe: '25.00' }]),
];

const renderPage = () =>
  render(
    <ToastContext.Provider value={{ showToast, dismissToast: vi.fn(), confirm }}>
      <MemoryRouter><ClinicServicesPage /></MemoryRouter>
    </ToastContext.Provider>,
  );
const rowOf = (name: string) => screen.getByText(name).closest('tr') as HTMLElement;

describe('ClinicServicesPage - catálogo de servicios', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(clinicServicesApi.list).mockResolvedValue(CATALOG);
  });

  it('Consultar todos los servicios: muestra descripción, estado y sucursales con tarifa', async () => {
    permissions = new Set(MANAGER);
    renderPage();

    expect(await screen.findByText('Consulta general')).toBeInTheDocument();
    expect(screen.getAllByRole('row').slice(1).map((row) => within(row).getAllByRole('cell')[0].textContent))
      .toEqual(['Cirugía menorHasta 30 minutos', 'Consulta generalHasta 30 minutos', 'EmergenciaHasta 30 minutos']);
    expect(within(rowOf('Consulta general')).getByText('Descripción de Consulta general')).toBeInTheDocument();
    expect(within(rowOf('Consulta general')).getByText('Activo')).toBeInTheDocument();
    expect(within(rowOf('Emergencia')).getByText('Inactivo')).toBeInTheDocument();
    expect(within(rowOf('Consulta general')).getByText(/Loja/)).toHaveTextContent(/Loja\s+\$\s?20,00/);
    expect(within(rowOf('Cirugía menor')).getByText('Sin tarifa')).toBeInTheDocument();
    expect(clinicServicesApi.list).toHaveBeenCalledWith({ nombre: '', estado: 'TODOS' });
  });

  it('Buscar por parte del nombre: consulta con el texto escrito', async () => {
    permissions = new Set(MANAGER);
    renderPage();
    await screen.findByText('Consulta general');

    await userEvent.type(screen.getByLabelText('Buscar servicio por nombre'), 'consulta');

    await waitFor(() => expect(clinicServicesApi.list).toHaveBeenLastCalledWith({ nombre: 'consulta', estado: 'TODOS' }));
  });

  it('el gerente puede filtrar por estado', async () => {
    permissions = new Set(MANAGER);
    renderPage();
    await screen.findByText('Consulta general');

    await userEvent.selectOptions(screen.getByLabelText('Estado'), 'INACTIVOS');

    await waitFor(() => expect(clinicServicesApi.list).toHaveBeenLastCalledWith({ nombre: '', estado: 'INACTIVOS' }));
  });

  it('Consulta de la recepcionista: solo pide activos y no ve filtro de estado ni opciones de gestión', async () => {
    permissions = new Set(RECEPTIONIST);
    vi.mocked(clinicServicesApi.list).mockResolvedValue(CATALOG.filter((item) => item.estado));
    renderPage();

    expect(await screen.findByText('Consulta general')).toBeInTheDocument();
    expect(clinicServicesApi.list).toHaveBeenCalledWith({ nombre: '', estado: 'ACTIVOS' });
    expect(screen.queryByText('Emergencia')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Estado')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Nuevo servicio' })).not.toBeInTheDocument();
  });

  it('el administrador o gerente ve "Nuevo servicio"', async () => {
    permissions = new Set(MANAGER);
    renderPage();
    expect(await screen.findByRole('link', { name: 'Nuevo servicio' })).toHaveAttribute('href', '/appointments/clinic-services/new');
  });

  it('Consultar sin resultados: muestra el mensaje de la búsqueda', async () => {
    permissions = new Set(MANAGER);
    renderPage();
    await screen.findByText('Consulta general');
    vi.mocked(clinicServicesApi.list).mockResolvedValue([]);

    await userEvent.type(screen.getByLabelText('Buscar servicio por nombre'), 'radiografía');

    expect(await screen.findByText(NO_RESULTS_MESSAGE)).toBeInTheDocument();
    expect(NO_RESULTS_MESSAGE).toBe('No hay servicios para los filtros seleccionados');
  });

  it('muestra el error de la API', async () => {
    permissions = new Set(MANAGER);
    vi.mocked(clinicServicesApi.list).mockRejectedValue(new Error('No tiene permisos para realizar esta acción'));
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('No tiene permisos para realizar esta acción');
  });

  it('el gerente ve "Modificar" en cada servicio; la recepcionista no', async () => {
    permissions = new Set(MANAGER);
    const { unmount } = renderPage();
    expect(await screen.findByRole('link', { name: 'Modificar Consulta general' }))
      .toHaveAttribute('href', '/appointments/clinic-services/Consulta general/edit');
    unmount();

    permissions = new Set(RECEPTIONIST);
    renderPage();
    await screen.findByText('Consulta general');
    expect(screen.queryByRole('link', { name: /^Modificar/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Acciones' })).not.toBeInTheDocument();
  });

  it('Inactivar un servicio: abre la confirmación, lo inactiva, avisa y recarga el catálogo', async () => {
    permissions = new Set(MANAGER);
    vi.mocked(clinicServicesApi.inactivate).mockResolvedValue({} as never);
    renderPage();

    await userEvent.click(await screen.findByRole('button', { name: 'Inactivar Consulta general' }));

    const dialog = screen.getByRole('dialog', { name: 'Inactivar servicio' });
    expect(within(dialog).getByText('Consulta general')).toBeInTheDocument();
    expect(within(dialog).getByText('Con tarifa en Loja, Vilcabamba')).toBeInTheDocument();
    expect(within(dialog).getByText(/No se podrán registrar citas nuevas/)).toBeInTheDocument();
    expect(within(dialog).getByText('Activo')).toBeInTheDocument();
    expect(within(dialog).getByText('Inactivo')).toBeInTheDocument();
    expect(clinicServicesApi.inactivate).not.toHaveBeenCalled();

    await userEvent.click(within(dialog).getByRole('button', { name: 'Confirmar' }));

    expect(clinicServicesApi.inactivate).toHaveBeenCalledWith('Consulta general');
    expect(showToast).toHaveBeenCalledWith('Servicio inactivado correctamente', 'success');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() => expect(clinicServicesApi.list).toHaveBeenCalledTimes(2));
  });

  it('al cancelar o cerrar la confirmación no cambia el estado', async () => {
    permissions = new Set(MANAGER);
    renderPage();

    await userEvent.click(await screen.findByRole('button', { name: 'Inactivar Consulta general' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Inactivar Consulta general' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    expect(clinicServicesApi.inactivate).not.toHaveBeenCalled();
  });

  it('Reactivar un servicio inactivo', async () => {
    permissions = new Set(MANAGER);
    vi.mocked(clinicServicesApi.reactivate).mockResolvedValue({} as never);
    renderPage();

    await userEvent.click(await screen.findByRole('button', { name: 'Reactivar Emergencia' }));

    const dialog = screen.getByRole('dialog', { name: 'Reactivar servicio' });
    expect(within(dialog).getByText(/Se podrán registrar citas nuevas/)).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Confirmar' }));

    expect(clinicServicesApi.reactivate).toHaveBeenCalledWith('Emergencia');
    expect(showToast).toHaveBeenCalledWith('Servicio reactivado correctamente', 'success');
  });

  it('muestra el rechazo de la API al cambiar el estado', async () => {
    permissions = new Set(MANAGER);
    vi.mocked(clinicServicesApi.inactivate).mockRejectedValue(new Error('No tiene permisos para realizar esta acción'));
    renderPage();

    await userEvent.click(await screen.findByRole('button', { name: 'Inactivar Consulta general' }));
    await userEvent.click(screen.getByRole('button', { name: 'Confirmar' }));

    expect(showToast).toHaveBeenCalledWith('No tiene permisos para realizar esta acción', 'error');
  });

  it('la recepcionista no ve Inactivar ni Reactivar', async () => {
    permissions = new Set(RECEPTIONIST);
    renderPage();
    await screen.findByText('Consulta general');

    expect(screen.queryByRole('button', { name: /^(Inactivar|Reactivar)/ })).not.toBeInTheDocument();
  });
});
