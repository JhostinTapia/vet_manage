export type ClinicService = {
  id: string;
  nombre: string;
  descripcion: string;
  duracionMaximaMin: number;
  estado: boolean;
  creadoEn: string;
};

export type ClinicServiceBranchRate = {
  id: string;
  nombre: string;
  importe: string;
};

export type ClinicServiceCatalogItem = {
  id: string;
  nombre: string;
  descripcion: string;
  duracionMaximaMin: number;
  estado: boolean;
  sucursalesConTarifa: ClinicServiceBranchRate[];
};

export type ClinicServiceStatusFilter = 'TODOS' | 'ACTIVOS' | 'INACTIVOS';

export type ClinicServiceDraft = {
  nombre: string;
  descripcion: string;
  duracionMaximaMin: number;
};
