import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CatalogsRedirect } from './catalogs-redirect';
import { SpeciesBreedsPage } from './species-breeds-page';

const {
  listSpeciesMock,
  registerSpeciesMock,
  updateSpeciesMock,
  changeSpeciesStatusMock,
  listBreedsMock,
  registerBreedMock,
  updateBreedMock,
  inactivateBreedMock,
  activateBreedMock,
  showToastMock,
  permissions,
} = vi.hoisted(() => ({
  listSpeciesMock: vi.fn(),
  registerSpeciesMock: vi.fn(),
  updateSpeciesMock: vi.fn(),
  changeSpeciesStatusMock: vi.fn(),
  listBreedsMock: vi.fn(),
  registerBreedMock: vi.fn(),
  updateBreedMock: vi.fn(),
  inactivateBreedMock: vi.fn(),
  activateBreedMock: vi.fn(),
  showToastMock: vi.fn(),
  permissions: new Set<string>(),
}));

vi.mock('../../pets/services/species.service', () => ({
  speciesApi: {
    listSpecies: listSpeciesMock,
    listActiveSpecies: vi.fn(async () => []),
    registerSpecies: registerSpeciesMock,
    updateSpecies: updateSpeciesMock,
    changeStatus: changeSpeciesStatusMock,
  },
}));

vi.mock('../../pets/services/breed.service', () => ({
  breedApi: {
    listBreeds: listBreedsMock,
    registerBreed: registerBreedMock,
    updateBreed: updateBreedMock,
    inactivateBreed: inactivateBreedMock,
    activateBreed: activateBreedMock,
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

const sampleSpecies = [
  { id: 'sp-1', name: 'Canino', description: 'Perros domésticos', isActive: true, createdAt: '2026-11-12T10:00:00Z', updatedAt: '2026-11-12T10:00:00Z' },
  { id: 'sp-2', name: 'Reptil', description: 'Tortugas e iguanas', isActive: false, createdAt: '2026-12-02T10:00:00Z', updatedAt: '2026-12-02T10:00:00Z' },
];

const sampleBreeds = [
  { id: 'br-1', name: 'Labrador Retriever', speciesId: 'sp-1', species: { id: 'sp-1', name: 'Canino' }, description: 'Raza grande', isActive: true, createdAt: '2026-11-12T10:00:00Z', updatedAt: '2026-11-12T10:00:00Z' },
  { id: 'br-2', name: 'Tortuga de orejas rojas', speciesId: 'sp-2', species: { id: 'sp-2', name: 'Reptil' }, description: null, isActive: true, createdAt: '2026-12-02T10:00:00Z', updatedAt: '2026-12-02T10:00:00Z' },
];

describe('SpeciesBreedsPage & CatalogsRedirect', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    permissions.clear();
    permissions.add('species:read');
    permissions.add('species:create');
    permissions.add('species:update');
    permissions.add('species:change-status');
    permissions.add('breeds:read');
    permissions.add('breeds:create');
    permissions.add('breeds:update');
    permissions.add('breeds:change-status');

    listSpeciesMock.mockResolvedValue(sampleSpecies);
    listBreedsMock.mockResolvedValue(sampleBreeds);
  });

  it('redirige /catalogs a /catalogs/procedures cuando el usuario solo tiene procedures:read', () => {
    permissions.clear();
    permissions.add('procedures:read');

    render(
      <MemoryRouter initialEntries={['/catalogs']}>
        <Routes>
          <Route path="/catalogs" element={<CatalogsRedirect />} />
          <Route path="/catalogs/procedures" element={<div>Página procedimientos</div>} />
          <Route path="/catalogs/species" element={<div>Página especies</div>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Página procedimientos')).toBeInTheDocument();
  });

  it('oculta la pestaña Razas cuando falta breeds:read y muestra el conteo de razas por especie', async () => {
    permissions.delete('breeds:read');
    render(<SpeciesBreedsPage />);

    expect(await screen.findByText('Canino')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Especies/i })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: /Razas/i })).not.toBeInTheDocument();
  });

  it('abre el panel de especie, permite agregar una raza con la especie preseleccionada y respeta permisos', async () => {
    const user = userEvent.setup();
    registerBreedMock.mockResolvedValue({
      id: 'br-3',
      name: 'Beagle',
      speciesId: 'sp-1',
      species: { id: 'sp-1', name: 'Canino' },
      description: null,
      isActive: true,
      createdAt: '2026-12-20T10:00:00Z',
      updatedAt: '2026-12-20T10:00:00Z',
    });

    render(<SpeciesBreedsPage />);
    await screen.findByText('Canino');
    await user.click(screen.getByRole('button', { name: 'Ver Canino' }));

    const panel = screen.getByRole('dialog', { name: 'Detalle de la especie' });
    expect(within(panel).getByText('Labrador Retriever')).toBeInTheDocument();
    expect(within(panel).getByRole('button', { name: 'Editar datos' })).toBeInTheDocument();
    expect(within(panel).getByRole('button', { name: 'Inactivar' })).toBeInTheDocument();

    await user.click(within(panel).getByRole('button', { name: '+ Nueva raza de Canino' }));
    const dialog = screen.getByRole('dialog', { name: 'Nueva raza' });
    expect(within(dialog).getByLabelText(/Especie/i)).toHaveValue('sp-1');

    await user.type(within(dialog).getByLabelText(/Nombre/i), 'Beagle');
    await user.click(within(dialog).getByRole('button', { name: 'Guardar raza' }));

    await waitFor(() =>
      expect(registerBreedMock).toHaveBeenCalledWith({
        name: 'Beagle',
        speciesId: 'sp-1',
        description: undefined,
      }),
    );
    expect(showToastMock).toHaveBeenCalledWith('Raza registrada exitosamente', 'success');
  });

  it('oculta Editar datos e Inactivar en el panel de especie cuando el usuario solo tiene species:read', async () => {
    const user = userEvent.setup();
    permissions.delete('species:update');
    permissions.delete('species:change-status');

    render(<SpeciesBreedsPage />);
    await screen.findByText('Canino');
    await user.click(screen.getByRole('button', { name: 'Ver Canino' }));

    const panel = screen.getByRole('dialog', { name: 'Detalle de la especie' });
    expect(within(panel).queryByRole('button', { name: 'Editar datos' })).not.toBeInTheDocument();
    expect(within(panel).queryByRole('button', { name: 'Inactivar' })).not.toBeInTheDocument();
    expect(within(panel).queryByRole('button', { name: 'Activar' })).not.toBeInTheDocument();
  });

  it('permite filtrar razas por especie e inactivar una raza desde su panel de detalle', async () => {
    const user = userEvent.setup();
    inactivateBreedMock.mockResolvedValue({ id: 'br-1', isActive: false, updatedAt: '2026-12-20T12:00:00Z' });

    render(<SpeciesBreedsPage />);
    await screen.findByText('Canino');

    await user.click(screen.getByRole('tab', { name: /Razas/i }));
    expect(screen.getByText('Labrador Retriever')).toBeInTheDocument();
    expect(screen.getByText('Tortuga de orejas rojas')).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Filtrar por especie'), 'sp-1');
    expect(screen.getByText('Labrador Retriever')).toBeInTheDocument();
    expect(screen.queryByText('Tortuga de orejas rojas')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Ver Labrador Retriever' }));
    const panel = screen.getByRole('dialog', { name: 'Detalle de la raza' });
    await user.click(within(panel).getByRole('button', { name: 'Inactivar' }));
    await user.click(screen.getByRole('button', { name: 'Sí, inactivar' }));

    await waitFor(() => expect(inactivateBreedMock).toHaveBeenCalledWith('br-1'));
    expect(showToastMock).toHaveBeenCalledWith('Raza inactivada correctamente', 'success');
  });

  it('valida el nombre obligatorio al registrar una nueva especie', async () => {
    const user = userEvent.setup();
    render(<SpeciesBreedsPage />);
    await screen.findByText('Canino');

    await user.click(screen.getByRole('button', { name: 'Nueva especie' }));
    const dialog = screen.getByRole('dialog', { name: 'Nueva especie' });
    await user.click(within(dialog).getByRole('button', { name: 'Guardar especie' }));

    expect(within(dialog).getByText('El nombre de la especie es obligatorio')).toBeInTheDocument();
    expect(registerSpeciesMock).not.toHaveBeenCalled();
  });
});
