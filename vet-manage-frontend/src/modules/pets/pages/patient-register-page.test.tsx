import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastContext } from '../../../common/components/toast-context';
import { clientsApi } from '../../clients/services/clients-api';
import { breedApi } from '../services/breed.service';
import { patientApi } from '../services/patient.service';
import { speciesApi } from '../services/species.service';
import { PatientRegisterPage } from './patient-register-page';

vi.mock('../services/species.service', () => ({
  speciesApi: { listActiveSpecies: vi.fn(), registerSpecies: vi.fn() },
}));
vi.mock('../services/breed.service', () => ({
  breedApi: { listActiveBreeds: vi.fn(), registerBreed: vi.fn() },
}));
vi.mock('../services/patient.service', () => ({
  patientApi: { registerPatient: vi.fn(), searchActiveClients: vi.fn() },
}));
vi.mock('../../clients/services/clients-api', () => ({
  clientsApi: { register: vi.fn() },
}));

let permissions = new Set<string>();
vi.mock('../../auth/auth-context', () => ({
  useAuth: () => ({ hasPermission: (key: string) => permissions.has(key) }),
}));

const showToast = vi.fn();

function renderPage() {
  return render(
    <ToastContext.Provider value={{ showToast, dismissToast: vi.fn(), confirm: vi.fn(async () => true) }}>
      <MemoryRouter initialEntries={['/pets/new']}>
        <Routes>
          <Route path="/pets/new" element={<PatientRegisterPage />} />
          <Route path="/pets/:patientId" element={<div>Ficha del paciente creado</div>} />
          <Route path="/pets" element={<div>Listado de pacientes</div>} />
        </Routes>
      </MemoryRouter>
    </ToastContext.Provider>,
  );
}

describe('PatientRegisterPage (/pets/new)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    permissions = new Set(['pets:create', 'pets:read', 'species:create', 'breeds:create', 'clients:create']);
    vi.mocked(speciesApi.listActiveSpecies).mockResolvedValue([{ id: 'sp-1', name: 'Canino' }]);
    vi.mocked(breedApi.listActiveBreeds).mockResolvedValue([{ id: 'br-1', name: 'Labrador' }]);
    vi.mocked(patientApi.searchActiveClients).mockResolvedValue([
      { id: 'cl-1', identification: '1710034065', firstName: 'María', lastName: 'López' },
    ]);
    vi.mocked(patientApi.registerPatient).mockResolvedValue({ id: 'pt-new', code: 'PAC-000099' } as never);
  });

  it('muestra las tres secciones y los radiogroups de Sexo y Estado reproductivo', async () => {
    renderPage();

    expect(await screen.findByRole('option', { name: 'Canino' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Datos del paciente' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Medidas' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Propietario' })).toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: 'Sexo' })).toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: 'Estado reproductivo' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Cancelar' })).toHaveAttribute('href', '/pets');
  });

  it('oculta los botones de creación inline sin permisos', async () => {
    permissions = new Set(['pets:create']);
    renderPage();
    await screen.findByRole('option', { name: 'Canino' });

    expect(screen.queryByRole('button', { name: 'Agregar especie' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Agregar raza' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /crear cliente nuevo/i })).not.toBeInTheDocument();
  });

  it('valida campos obligatorios sin llamar a la API', async () => {
    renderPage();
    await screen.findByRole('option', { name: 'Canino' });

    await userEvent.click(screen.getByRole('button', { name: 'Guardar paciente' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Por favor, complete todos los campos obligatorios');
    expect(patientApi.registerPatient).not.toHaveBeenCalled();
  });

  it('permite crear especie, raza y cliente en SidePanel sin perder los demás datos y navega a la ficha', async () => {
    vi.mocked(speciesApi.registerSpecies).mockResolvedValue({
      id: 'sp-2',
      name: 'Hurón',
      isActive: true,
      createdAt: '',
      updatedAt: '',
    });
    vi.mocked(breedApi.registerBreed).mockResolvedValue({
      id: 'br-2',
      name: 'Sable',
      speciesId: 'sp-2',
      isActive: true,
      createdAt: '',
      updatedAt: '',
    });
    vi.mocked(clientsApi.register).mockResolvedValue({
      id: 'cl-new',
      personId: 'p-new',
      identificationType: 'CEDULA',
      identification: '1710034065',
      firstName: 'Sofía',
      lastName: 'Mora',
      email: 'sofia@correo.com',
      phoneCountryCode: '+593',
      phone: '0991234567',
      address: 'Av. Loja 123',
      status: 'ACTIVE',
      roles: [{ name: 'client', displayName: 'Cliente' }],
      existingPerson: false,
      passwordAssigned: true,
      credentialsSent: true,
    });

    const user = userEvent.setup();
    renderPage();
    await screen.findByRole('option', { name: 'Canino' });

    await user.type(screen.getByLabelText(/^Nombre/i), 'Pelusa');
    await user.type(screen.getByLabelText(/Fecha de nacimiento/i), '2024-05-10');

    // Crear especie sin salir del formulario
    await user.click(screen.getByRole('button', { name: 'Agregar especie' }));
    const speciesPanel = screen.getByRole('dialog', { name: 'Agregar especie' });
    await user.type(within(speciesPanel).getByLabelText(/Nombre de la especie/i), 'Hurón');
    await user.click(within(speciesPanel).getByRole('button', { name: 'Guardar especie' }));

    await waitFor(() => expect(screen.getByLabelText(/^Especie/i)).toHaveValue('sp-2'));
    expect(screen.getByLabelText(/^Nombre/i)).toHaveValue('Pelusa');

    // Crear raza para la especie recién creada
    await user.click(screen.getByRole('button', { name: 'Agregar raza' }));
    const breedPanel = screen.getByRole('dialog', { name: 'Agregar raza' });
    await user.type(within(breedPanel).getByLabelText(/Nombre de la raza/i), 'Sable');
    await user.click(within(breedPanel).getByRole('button', { name: 'Guardar raza' }));

    await waitFor(() => expect(screen.getByLabelText(/^Raza/i)).toHaveValue('br-2'));

    // Sexo, estado reproductivo y medidas
    await user.click(screen.getByRole('radio', { name: 'Hembra' }));
    await user.click(screen.getByRole('radio', { name: 'Esterilizado' }));
    await user.type(screen.getByLabelText(/Peso/i), '2.5');
    await user.type(screen.getByLabelText(/Talla/i), '30');

    // Crear cliente nuevo en SidePanel
    await user.click(screen.getByRole('button', { name: /crear cliente nuevo/i }));
    const clientPanel = screen.getByRole('dialog', { name: 'Crear cliente nuevo' });
    await user.type(within(clientPanel).getByLabelText(/Número de Cédula/i), '1710034065');
    await user.type(within(clientPanel).getByLabelText(/Nombres/i), 'Sofía');
    await user.type(within(clientPanel).getByLabelText(/Apellidos/i), 'Mora');
    await user.type(within(clientPanel).getByLabelText(/Correo electrónico/i), 'sofia@correo.com');
    await user.type(within(clientPanel).getByLabelText(/Teléfono/i), '0991234567');
    await user.type(within(clientPanel).getByLabelText(/Dirección/i), 'Av. Loja 123');
    await user.click(within(clientPanel).getByRole('button', { name: 'Guardar cliente' }));

    await waitFor(() => expect(screen.getByText('Sofía Mora')).toBeInTheDocument());

    await user.click(screen.getByRole('button', { name: 'Guardar paciente' }));

    await waitFor(() =>
      expect(patientApi.registerPatient).toHaveBeenCalledWith({
        name: 'Pelusa',
        speciesId: 'sp-2',
        breedId: 'br-2',
        gender: 'FEMALE',
        birthDate: '10-05-2024',
        weightKg: 2.5,
        heightCm: 30,
        reproductiveStatus: 'STERILIZED',
        clientId: 'cl-new',
      }),
    );
    expect(showToast).toHaveBeenCalledWith('Paciente registrado exitosamente', 'success');
    expect(await screen.findByText('Ficha del paciente creado')).toBeInTheDocument();
  });
});
