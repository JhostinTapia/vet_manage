export type RoomType = 'CONSULTORIO' | 'QUIROFANO';

export type Room = {
  id: string;
  nombre: string;
  tipo: RoomType;
};

export type Branch = {
  id: string;
  nombre: string;
  salas: Room[];
};

export type BranchRecord = {
  id: string;
  nombre: string;
  direccion: string;
  estado: boolean;
};

export type BranchDraft = Pick<BranchRecord, 'nombre' | 'direccion'>;

export type RoomRecord = {
  id: string;
  sucursalId: string;
  nombre: string;
  tipo: RoomType;
  estado: boolean;
};

export type RoomDraft = Pick<RoomRecord, 'sucursalId' | 'nombre'>;

export type RoomNameDraft = Pick<RoomRecord, 'nombre'>;

export type RoomBranch = {
  id: string;
  nombre: string;
  estado: boolean;
};

export type ClinicService = {
  id: string;
  nombre: string;
  descripcion?: string | null;
  duracionMaximaMin: number;
};

export type DiaSemana = 'LUNES' | 'MARTES' | 'MIERCOLES' | 'JUEVES' | 'VIERNES' | 'SABADO';

export type WorkSchedule = {
  id: string;
  veterinarioId: string;
  veterinarioNombre: string;
  sucursalId: string;
  sucursalNombre: string;
  diaSemana: DiaSemana;
  horaInicio: string;
  horaFin: string;
  estado: boolean;
  creadoEn: string;
  actualizadoEn: string;
};

export type WorkScheduleFormData = {
  veterinarioId: string;
  sucursalId: string;
  diaSemana: DiaSemana;
  horaInicio: string;
  horaFin: string;
};

export type VeterinarianOption = {
  id: string;
  person: {
    firstName: string;
    lastName: string;
  };
};

export type SaturdayShift = {
  id: string;
  fecha: string;
  justificacion: string | null;
  sucursalId: string;
  sucursalNombre: string;
  veterinarioId: string;
  veterinarioNombre: string;
  horaInicio: string;
  horaFin: string;
};

// Prisma serializa las fechas y horas como ISO; GET incluye estas relaciones.
export type SaturdayShiftRecord = {
  id: string;
  fecha: string;
  justificacion: string | null;
  sucursalId: string;
  horarioBaseId: string;
};

export type SaturdayShiftResponse = SaturdayShiftRecord & {
  sucursal: { id: string; nombre: string };
  horarioBase: {
    veterinarioId: string;
    horaInicio: string;
    horaFin: string;
    veterinario: { person: { firstName: string; lastName: string } };
  };
};

export type GenerateSaturdayShiftsData = {
  sucursalId: string;
  fechas: string[];
  veterinarioIds: string[];
  asignaciones?: Array<{ fecha: string; veterinarioId: string }>;
};

export type SubstituteSaturdayShiftData = {
  veterinarioId: string;
  justificacion: string;
};

export type MyAvailabilitySlot = {
  id: string;
  horaInicio: string;
  horaFin: string;
};

export type MyAvailabilityJornada = {
  horarioBaseId: string;
  sucursalId: string;
  sucursalNombre: string;
  horaInicio: string;
  horaFin: string;
  franjas: MyAvailabilitySlot[];
};

export type MyAvailability = {
  fecha: string;
  diaSemana: DiaSemana;
  jornadas: MyAvailabilityJornada[];
};

export type SaveMyAvailabilityData = {
  fecha: string;
  horarioBaseId: string;
  franjas: Array<{ horaInicio: string; horaFin: string }>;
};

export type ConsultAvailableResourcesParams = {
  sucursalId: string;
  fecha: string;
  hora: string;
  duracionMin: number;
};

export type AvailableResource = {
  id: string;
  nombre: string;
};

export type AvailableResources = {
  fecha: string;
  hora: string;
  duracionMin: number;
  veterinarios: AvailableResource[];
  consultorios: AvailableResource[];
  disponible: boolean;
  mensaje: string;
};
