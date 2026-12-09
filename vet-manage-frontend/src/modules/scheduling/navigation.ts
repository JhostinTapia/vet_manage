// El menú y las rutas de la agenda se generan desde esta lista; cada sección exige su permiso.
export type SchedulingPath =
  | 'calendar'
  | 'resources'
  | 'work-schedules'
  | 'saturday-shifts'
  | 'my-availability'
  | 'blocks'
  | 'rates'
  | 'clinic-services'
  | 'branches'
  | 'rooms'
  | 'appointments';

export type SchedulingSection = {
  label: string;
  path: SchedulingPath;
  permission: string;
  description: string;
};

export const SCHEDULING_SECTIONS: SchedulingSection[] = [
  { label: 'Calendario de citas', path: 'calendar', permission: 'calendar:read', description: 'Citas y disponibilidad por sucursal en día, semana y mes.' },
  {
    label: 'Citas',
    path: 'appointments',
    permission: 'appointments:read',
    description: 'Consulta, modificación y cancelación de citas registradas.',
  },
  {
    label: 'Recursos disponibles',
    path: 'resources',
    permission: 'resources:read-availability',
    description: 'Consulta veterinarios y consultorios libres por sucursal e intervalo.',
  },
  {
    label: 'Horarios base',
    path: 'work-schedules',
    permission: 'work-schedules:read',
    description: 'Jornada autorizada de cada veterinario por sucursal y día.',
  },
  {
    label: 'Turnos de sábado',
    path: 'saturday-shifts',
    permission: 'saturday-shifts:read',
    description: 'Un único veterinario por sucursal y sábado, con sustitución justificada.',
  },
  {
    label: 'Mi disponibilidad',
    path: 'my-availability',
    permission: 'daily-availability:manage-own',
    description: 'Franjas que habilitas para una fecha dentro de tu jornada.',
  },
  {
    label: 'Bloqueos',
    path: 'blocks',
    permission: 'schedule-blocks:read',
    description: 'Bloqueos de horario de un veterinario o de toda la sucursal.',
  },
  {
    label: 'Tarifas',
    path: 'rates',
    permission: 'rates:read',
    description: 'Tarifas por servicio y sucursal con historial de precios.',
  },
  {
    label: 'Servicios',
    path: 'clinic-services',
    permission: 'services:read',
    description: 'Servicios de atención con su descripción, estado y sucursales con tarifa.',
  },
  {
    label: 'Sucursales',
    path: 'branches',
    permission: 'branches:manage',
    description: 'Sedes de la clínica con su dirección y estado.',
  },
  {
    label: 'Consultorios y salas',
    path: 'rooms',
    permission: 'rooms:read',
    description: 'Consultorios y quirófanos de cada sucursal con su estado.',
  },
];
