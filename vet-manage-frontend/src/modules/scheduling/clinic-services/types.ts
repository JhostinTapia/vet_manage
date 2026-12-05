export type ClinicService = {
  id: string;
  nombre: string;
  descripcion: string;
  duracionMaximaMin: number;
  estado: boolean;
  creadoEn: string;
};

export type ClinicServiceDraft = {
  nombre: string;
  descripcion: string;
  duracionMaximaMin: number;
};
