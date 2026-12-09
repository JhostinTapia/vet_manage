import { describe, expect, it } from 'vitest';
import { SCHEDULING_SECTIONS } from './navigation';

describe('Navegación de la agenda - catálogos', () => {
  it('incluye Tarifas, Servicios, Sucursales y Consultorios y salas con su permiso', () => {
    const sections = Object.fromEntries(SCHEDULING_SECTIONS.map(({ path, label, permission }) => [path, { label, permission }]));

    expect(sections.rates).toEqual({ label: 'Tarifas', permission: 'rates:read' });
    expect(sections['clinic-services']).toEqual({ label: 'Servicios', permission: 'services:read' });
    expect(sections.branches).toEqual({ label: 'Sucursales', permission: 'branches:manage' });
    expect(sections.rooms).toEqual({ label: 'Consultorios y salas', permission: 'rooms:read' });
  });

  it('cada sección tiene una ruta distinta', () => {
    const paths = SCHEDULING_SECTIONS.map((section) => section.path);
    expect(new Set(paths).size).toBe(paths.length);
  });
});
