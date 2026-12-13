// Vacunaciones (HU-21).

export type DoseUnit = 'ML' | 'MG' | 'TABLET' | 'DOSE';
export type VaccinationStatus = 'ACTIVE' | 'VOIDED';

// Vacuna que se puede elegir. Hoy sale de una lista fija del API; luego, del inventario (Módulo 3).
export interface VaccineOption {
  id: string;
  name: string;
  laboratory: string;
}

export interface Vaccination {
  id: string;
  vaccineId: string | null;
  vaccineName: string;
  laboratory: string;
  lot: string;
  dose: string;
  doseAmount: number;
  doseUnit: DoseUnit;
  applicationDate: string;
  nextDoseDate: string | null;
  observations: string | null;
  status: VaccinationStatus;
  voidReason: string | null;
  voidedAt: string | null;
  voidedBy: { id: string; fullName: string } | null;
  appliedBy: { id: string; fullName: string };
  registeredAt: string;
}

// Lo que envía el formulario. El responsable y la fecha de registro los pone el servidor.
export interface RegisterVaccinationDraft {
  applicationDate: string;
  vaccineId: string;
  lot: string;
  dose: string;
  nextDoseDate?: string;
  observations?: string;
}

export type UpdateVaccinationDraft = RegisterVaccinationDraft;

export interface VaccinationChange {
  id: string;
  field: string;
  fieldLabel: string;
  previousValue: string | null;
  newValue: string | null;
  changedBy: { id: string; fullName: string };
  changedAt: string;
  changedAtLabel: string;
}
