import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CatalogsPage } from './catalogs-page';

vi.mock('../../pets/pages/species-page', () => ({ SpeciesPage: () => <p>Panel de especies</p> }));
vi.mock('../../pets/pages/breeds-page', () => ({ BreedsPage: () => <p>Panel de razas</p> }));
vi.mock('../procedure-types-page', () => ({ ProcedureTypesPage: () => <p>Panel de tipos de procedimiento</p> }));
vi.mock('../procedures-page', () => ({ ProceduresPage: () => <p>Panel de procedimientos clínicos</p> }));

let permissions = new Set<string>();
vi.mock('../../auth/auth-context', () => ({
  useAuth: () => ({ hasPermission: (permission: string) => permissions.has(permission) }),
}));

describe('CatalogsPage', () => {
  beforeEach(() => {
    permissions = new Set();
  });

  it('muestra la pestaña Especies a quien tiene species:read', () => {
    permissions = new Set(['species:read', 'breeds:read']);
    render(<CatalogsPage />);

    expect(screen.getByRole('tab', { name: 'Especies' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Panel de especies')).toBeInTheDocument();
  });

  it('oculta Especies sin species:read y abre la primera pestaña permitida', () => {
    permissions = new Set(['breeds:read']);
    render(<CatalogsPage />);

    expect(screen.queryByRole('tab', { name: 'Especies' })).not.toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Razas' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.queryByText('Panel de especies')).not.toBeInTheDocument();
    expect(screen.getByText('Panel de razas')).toBeInTheDocument();
  });

  it('muestra el catálogo de tipos de procedimiento con procedure-types:read', () => {
    permissions = new Set(['procedure-types:read']);
    render(<CatalogsPage />);

    expect(screen.getByRole('tab', { name: 'Tipos de procedimiento' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Panel de tipos de procedimiento')).toBeInTheDocument();
  });

  it('separa el catálogo de procedimientos del catálogo de tipos', () => {
    permissions = new Set(['procedures:read']);
    render(<CatalogsPage />);

    expect(screen.getByRole('tab', { name: 'Procedimientos clínicos' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText('Panel de procedimientos clínicos')).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Tipos de procedimiento' })).not.toBeInTheDocument();
  });
});
