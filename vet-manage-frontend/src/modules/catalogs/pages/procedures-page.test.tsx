import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProceduresPage } from './procedures-page';

const {
  listProceduresMock,
  listAgendaServicesMock,
  registerProcedureMock,
  changeProcedureStatusMock,
  listTypesMock,
  registerTypeMock,
  changeTypeStatusMock,
  listProductsMock,
  showToastMock,
  permissions,
} = vi.hoisted(() => ({
  listProceduresMock: vi.fn(),
  listAgendaServicesMock: vi.fn(),
  registerProcedureMock: vi.fn(),
  changeProcedureStatusMock: vi.fn(),
  listTypesMock: vi.fn(),
  registerTypeMock: vi.fn(),
  changeTypeStatusMock: vi.fn(),
  listProductsMock: vi.fn(),
  showToastMock: vi.fn(),
  permissions: new Set<string>(),
}));

vi.mock('../procedures.service', () => ({
  proceduresApi: {
    list: listProceduresMock,
    listAgendaServices: listAgendaServicesMock,
    register: registerProcedureMock,
    changeStatus: changeProcedureStatusMock,
  },
}));

vi.mock('../procedure-types.service', () => ({
  procedureTypesApi: {
    list: listTypesMock,
    listActive: vi.fn(async () => []),
    register: registerTypeMock,
    changeStatus: changeTypeStatusMock,
  },
}));

vi.mock('../../inventory/services/inventory-api', () => ({
  inventoryApi: {
    listProducts: listProductsMock,
  },
}));

vi.mock('../../auth/auth-context', () => ({
  useAuth: () => ({
    hasPermission: (key: string) => permissions.has(key),
  }),
}));

vi.mock('../../../common/components/toast-context', () => ({
  useToast: () => ({ showToast: showToastMock }),
}));

const sampleTypes = [
  { id: 't1', name: 'Cirugía', description: 'Cirugías', isActive: true, createdAt: '', updatedAt: '' },
  { id: 't2', name: 'Cuidados clínicos', description: null, isActive: true, createdAt: '', updatedAt: '' },
];

const sampleServices = [
  { id: 's1', nombre: 'Cirugía menor', duracionMaximaMin: 120 },
  { id: 's2', nombre: 'Consulta general', duracionMaximaMin: 30 },
];

const sampleProcedures = [
  {
    id: 'p1',
    procedureTypeId: 't1',
    servicioId: 's1',
    name: 'Esterilización canina',
    description: 'Ovariohisterectomía',
    basePrice: '120.00',
    prerequisites: 'Ayuno de 12 horas',
    requiresHospitalization: true,
    isActive: true,
    procedureType: { id: 't1', name: 'Cirugía' },
    servicio: { id: 's1', nombre: 'Cirugía menor', duracionMaximaMin: 120 },
    supplies: [{ productId: 'prod-1', quantity: 2, product: { id: 'prod-1', code: 'INS-01', name: 'Jeringa 3 ml' } }],
  },
  {
    id: 'p2',
    procedureTypeId: 't2',
    servicioId: null,
    name: 'Limpieza de herida',
    description: 'Lavado y vendaje',
    basePrice: '18.00',
    prerequisites: null,
    requiresHospitalization: false,
    isActive: false,
    procedureType: { id: 't2', name: 'Cuidados clínicos' },
    servicio: null,
    supplies: [],
  },
];

describe('ProceduresPage', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    permissions.clear();
    permissions.add('procedures:read');
    permissions.add('procedures:create');
    permissions.add('procedures:deactivate');
    permissions.add('procedure-types:read');
    permissions.add('procedure-types:create');
    permissions.add('procedure-types:inactivate');

    listProceduresMock.mockResolvedValue(sampleProcedures);
    listAgendaServicesMock.mockResolvedValue(sampleServices);
    listTypesMock.mockResolvedValue(sampleTypes);
    listProductsMock.mockResolvedValue([
      { id: 'prod-1', code: 'INS-01', name: 'Jeringa 3 ml', stock: 40 },
    ]);
  });

  it('muestra la tabla con «Se agenda como», filtra por búsqueda/estado y ofrece «Limpiar filtros»', async () => {
    const user = userEvent.setup();
    render(<ProceduresPage />);

    expect(await screen.findByText('Esterilización canina')).toBeInTheDocument();
    expect(screen.getByText('Cirugía menor')).toBeInTheDocument();
    expect(screen.getByText('Solo en atención')).toBeInTheDocument();

    await user.type(screen.getByPlaceholderText('Buscar procedimiento'), 'inexistente');
    expect(screen.getByText('No se encontraron procedimientos con el criterio ingresado')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Limpiar filtros' }));
    expect(screen.getByText('Esterilización canina')).toBeInTheDocument();
  });

  it('muestra el detalle con servicio y duración, y permite inactivar con confirmación', async () => {
    const user = userEvent.setup();
    changeProcedureStatusMock.mockResolvedValue({ ...sampleProcedures[0], isActive: false });
    render(<ProceduresPage />);

    await screen.findByText('Esterilización canina');
    await user.click(screen.getByRole('button', { name: 'Ver Esterilización canina' }));

    const panel = screen.getByRole('dialog', { name: 'Detalle del procedimiento' });
    expect(within(panel).getByText('Hasta 120 min')).toBeInTheDocument();
    expect(within(panel).getByText('Ayuno de 12 horas')).toBeInTheDocument();
    expect(within(panel).getByText('Jeringa 3 ml')).toBeInTheDocument();

    await user.click(within(panel).getByRole('button', { name: 'Inactivar' }));
    await user.click(screen.getByRole('button', { name: 'Sí, inactivar' }));

    await waitFor(() => expect(changeProcedureStatusMock).toHaveBeenCalledWith('p1', false));
    expect(showToastMock).toHaveBeenCalledWith('Procedimiento inactivado correctamente', 'success');
  });

  it('gestiona tipos desde el panel lateral y valida duplicados', async () => {
    const user = userEvent.setup();
    render(<ProceduresPage />);

    await screen.findByText('Esterilización canina');
    await user.click(screen.getByRole('button', { name: /Tipos/i }));

    const panel = screen.getByRole('dialog', { name: 'Tipos de procedimiento' });
    await user.click(within(panel).getByRole('button', { name: '+ Nuevo tipo' }));
    await user.type(within(panel).getByLabelText(/Nombre del tipo/i), 'Cirugía');
    await user.click(within(panel).getByRole('button', { name: 'Guardar tipo' }));

    expect(within(panel).getByText('Ya existe un tipo de procedimiento con ese nombre')).toBeInTheDocument();
  });

  it('valida obligatorios, crea tipo en línea, elige servicio, agrega insumo y registra el procedimiento', async () => {
    const user = userEvent.setup();
    const createdType = {
      id: 't3',
      name: 'Odontología',
      description: null,
      isActive: true,
      createdAt: '',
      updatedAt: '',
    };
    registerTypeMock.mockResolvedValue(createdType);
    registerProcedureMock.mockResolvedValue({
      id: 'p3',
      procedureTypeId: 't3',
      servicioId: 's1',
      name: 'Profilaxis dental',
      description: null,
      basePrice: '55.00',
      prerequisites: null,
      requiresHospitalization: false,
      isActive: true,
      procedureType: { id: 't3', name: 'Odontología' },
      servicio: { id: 's1', nombre: 'Cirugía menor', duracionMaximaMin: 120 },
      supplies: [{ productId: 'prod-1', quantity: 1, product: { id: 'prod-1', code: 'INS-01', name: 'Jeringa 3 ml' } }],
    });

    render(<ProceduresPage />);
    await screen.findByText('Esterilización canina');

    await user.click(screen.getByRole('button', { name: 'Nuevo procedimiento' }));
    const dialog = screen.getByRole('dialog', { name: 'Nuevo procedimiento clínico' });

    // Validación de campos obligatorios
    await user.click(within(dialog).getByRole('button', { name: 'Guardar procedimiento' }));
    expect(within(dialog).getByText('Selecciona un tipo de procedimiento')).toBeInTheDocument();
    expect(within(dialog).getByText('El nombre es obligatorio')).toBeInTheDocument();
    expect(within(dialog).getByText('Ingresa un precio válido (máximo 10,000.00)')).toBeInTheDocument();

    // Crear tipo en línea desde el desplegable
    await user.click(within(dialog).getByRole('button', { name: /Tipo de procedimiento/i }));
    await user.type(within(dialog).getByLabelText('Buscar tipo'), 'Odontología');
    await user.click(within(dialog).getByRole('button', { name: 'Crear tipo «Odontología»' }));
    await user.click(within(dialog).getByRole('button', { name: 'Crear y elegir' }));
    await waitFor(() => expect(registerTypeMock).toHaveBeenCalledWith({ name: 'Odontología', description: undefined }));

    // Nombre, servicio y precio
    await user.type(within(dialog).getByLabelText(/Nombre del procedimiento/i), 'Profilaxis dental');
    await user.click(within(dialog).getByRole('button', { name: /Se agenda como/i }));
    await user.click(within(dialog).getByRole('option', { name: /Cirugía menor/i }));
    expect(within(dialog).getByText('Agenda: Cirugía menor')).toBeInTheDocument();

    await user.type(within(dialog).getByLabelText(/Precio base/i), '55');

    // Buscar y agregar insumo
    await user.type(within(dialog).getByLabelText('Buscar producto del inventario'), 'jeringa');
    const option = await within(dialog).findByRole('option', { name: /Jeringa 3 ml/i });
    await user.click(option);
    expect(within(dialog).getByText('1 insumo')).toBeInTheDocument();

    // Guardar
    await user.click(within(dialog).getByRole('button', { name: 'Guardar procedimiento' }));
    await waitFor(() =>
      expect(registerProcedureMock).toHaveBeenCalledWith({
        procedureTypeId: 't3',
        servicioId: 's1',
        name: 'Profilaxis dental',
        description: undefined,
        basePrice: 55,
        prerequisites: undefined,
        requiresHospitalization: false,
        supplies: [{ productId: 'prod-1', quantity: 1 }],
      }),
    );
    expect(showToastMock).toHaveBeenCalledWith('Procedimiento registrado exitosamente', 'success');
  });
});
