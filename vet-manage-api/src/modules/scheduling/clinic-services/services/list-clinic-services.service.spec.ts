import { describe, expect, it, vi } from 'vitest';
import { ListClinicServicesService } from './list-clinic-services.service.js';

const decimal = (value: number) => ({ toFixed: (digits: number) => value.toFixed(digits) });

const rows = [
  {
    id: 'cg',
    nombre: 'Consulta general',
    descripcion: 'Revisión general',
    duracionMaximaMin: 30,
    estado: true,
    creadoEn: new Date(),
    tarifas: [
      { importe: decimal(20), sucursal: { id: 'loja', nombre: 'Loja' } },
      { importe: decimal(18.5), sucursal: { id: 'vil', nombre: 'Vilcabamba' } },
    ],
  },
];

function build(permissions: string[]) {
  const repository = { list: vi.fn(async () => rows) };
  const access = { getPermissionKeys: vi.fn(async () => new Set(permissions)) };
  return { service: new ListClinicServicesService(repository as never, access as never), repository, access };
}

const MANAGER = ['services:read', 'services:manage'];
const RECEPTIONIST = ['services:read'];

describe('ListClinicServicesService', () => {
  it('Consultar todos los servicios: el gerente ve activos e inactivos, con descripción y sucursales con tarifa', async () => {
    const { service, repository, access } = build(MANAGER);

    await expect(service.list('gerente', {})).resolves.toEqual([
      {
        id: 'cg',
        nombre: 'Consulta general',
        descripcion: 'Revisión general',
        duracionMaximaMin: 30,
        estado: true,
        sucursalesConTarifa: [
          { id: 'loja', nombre: 'Loja', importe: '20.00' },
          { id: 'vil', nombre: 'Vilcabamba', importe: '18.50' },
        ],
      },
    ]);
    expect(access.getPermissionKeys).toHaveBeenCalledWith('gerente');
    expect(repository.list).toHaveBeenCalledWith({ nombre: undefined, estado: undefined });
  });

  it('Buscar por parte del nombre: limpia los espacios de la búsqueda', async () => {
    const { service, repository } = build(MANAGER);

    await service.list('admin', { nombre: '  consulta  ' });
    expect(repository.list).toHaveBeenCalledWith({ nombre: 'consulta', estado: undefined });
  });

  it('el gerente puede filtrar por activos o inactivos', async () => {
    const { service, repository } = build(MANAGER);

    await service.list('gerente', { estado: 'inactivos' });
    expect(repository.list).toHaveBeenLastCalledWith({ nombre: undefined, estado: false });
    await service.list('gerente', { estado: 'ACTIVOS' });
    expect(repository.list).toHaveBeenLastCalledWith({ nombre: undefined, estado: true });
    await service.list('gerente', { estado: 'otro' });
    expect(repository.list).toHaveBeenLastCalledWith({ nombre: undefined, estado: undefined });
  });

  it('Consulta de la recepcionista: solo recibe servicios activos aunque pida los inactivos', async () => {
    const { service, repository } = build(RECEPTIONIST);

    await service.list('recepcion', { estado: 'INACTIVOS' });
    expect(repository.list).toHaveBeenCalledWith({ nombre: undefined, estado: true });
  });
});
