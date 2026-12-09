import { Injectable } from '@nestjs/common';
import { AccessService } from '../../../identity/services/access.service.js';
import { ClinicServiceRepository } from '../repositories/clinic-service.repository.js';

export type ClinicServiceStatusFilter = 'TODOS' | 'ACTIVOS' | 'INACTIVOS';

export type ClinicServiceCatalogItem = {
  id: string;
  nombre: string;
  descripcion: string;
  duracionMaximaMin: number;
  estado: boolean;
  sucursalesConTarifa: { id: string; nombre: string; importe: string }[];
};

const STATUS_FILTER: Record<ClinicServiceStatusFilter, boolean | undefined> = {
  TODOS: undefined,
  ACTIVOS: true,
  INACTIVOS: false,
};

@Injectable()
export class ListClinicServicesService {
  constructor(
    private readonly repository: ClinicServiceRepository,
    private readonly access: AccessService,
  ) {}

  // Quien no gestiona servicios (por ejemplo, la recepción) solo ve los activos, sin importar el filtro.
  async list(userId: string, query: { nombre?: unknown; estado?: unknown }): Promise<ClinicServiceCatalogItem[]> {
    const permissions = await this.access.getPermissionKeys(userId);
    const canManage = permissions.has('services:manage');

    const nombre = typeof query.nombre === 'string' ? query.nombre.trim().replace(/\s+/g, ' ') : '';
    const requested = typeof query.estado === 'string' ? query.estado.toUpperCase() : 'TODOS';
    const estado = canManage
      ? STATUS_FILTER[(requested in STATUS_FILTER ? requested : 'TODOS') as ClinicServiceStatusFilter]
      : true;

    const services = await this.repository.list({ nombre: nombre || undefined, estado });
    return services.map(({ tarifas, creadoEn: _creadoEn, ...service }) => ({
      ...service,
      sucursalesConTarifa: tarifas.map((tarifa) => ({
        id: tarifa.sucursal.id,
        nombre: tarifa.sucursal.nombre,
        importe: tarifa.importe.toFixed(2),
      })),
    }));
  }
}
