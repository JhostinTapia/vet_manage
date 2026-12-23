export type AppointmentDraft = {
  sucursalId: string;
  clienteId: string;
  pacienteId: string;
  servicioId: string;
  veterinarioId: string;
  salaId: string;
  fecha: string;
  horaInicio: string;
  duracionMin: number;
};

export type RegisteredAppointment = {
  id: string;
  numero: number;
  fechaHora: string;
  fechaHoraFin: string;
  estado: 'PROGRAMADA' | string;
  importeReserva: number | string;
};

export type AppointmentStatus =
  | 'PROGRAMADA'
  | 'CONFIRMADA'
  | 'EN_CURSO'
  | 'FINALIZADA'
  | 'CANCELADA'
  | 'NO_ASISTIO';

export type Appointment = {
  id: string;
  numero: number;
  estado: AppointmentStatus;
  fechaHora: string;
  fechaHoraFin: string;
  paciente: string;
  pacienteEstado?: 'ACTIVE' | 'INACTIVE' | 'DEACTIVATED' | string;
  sucursal: string;
  sala: string;
  veterinario: string;
  tienePagoAprobado: boolean;
};

export type CancelAppointmentDraft = {
  motivo: string;
};

export type CancelledAppointment = {
  id: string;
  estado: 'CANCELADA';
  motivo: string;
  canceladaPorId: string;
  fechaCancelacion: string;
};

export type ClinicalAttentionContext = {
  appointmentId: string;
  appointmentStatus: AppointmentStatus;
  appointmentDate: string;
  canStart: boolean;
  canRegister: boolean;
  patient: { id: string; name: string; status: 'ACTIVE' | 'INACTIVE' | 'DEACTIVATED' | string };
  client: { id: string; name: string; status: 'ACTIVE' | 'INACTIVE' | 'DEACTIVATED' | string };
  clinicalHistory: { id: string; historyNumber: string } | null;
  clinicalAttention: {
    id: string;
    reasonForVisit: string;
    diagnosis: string;
    observations: string | null;
    createdAt: string;
    createdAtLabel: string;
  } | null;
};

export type RegisterClinicalAttentionDraft = {
  reasonForVisit: string;
  diagnosis: string;
  observations?: string;
};

export type RegisteredClinicalAttention = {
  id: string;
  appointmentId: string;
  patientId: string;
  clientId: string;
  clinicalHistoryId: string;
  reasonForVisit: string;
  diagnosis: string;
  observations: string | null;
  createdByUserId: string;
  createdAt: string;
  createdAtLabel: string;
  appointmentStatus: 'FINALIZADA';
  correction: { available: boolean; changeId: string; attentionId: string };
};
