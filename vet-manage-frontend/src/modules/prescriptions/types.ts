// Receta médica de la atención clínica (HU-34).
export type DoseUnit = 'MG' | 'MCG' | 'G' | 'ML' | 'UI' | 'TABLET' | 'CAPSULE' | 'DROP' | 'DOSE';

export type AdministrationRoute =
  | 'ORAL'
  | 'SUBCUTANEOUS'
  | 'INTRAMUSCULAR'
  | 'INTRAVENOUS'
  | 'TOPICAL'
  | 'OPHTHALMIC'
  | 'OTIC'
  | 'RECTAL'
  | 'INHALED';

export type Medication = {
  medicationName: string;
  presentation: string;
  concentration: string | null;
  doseAmount: number;
  doseUnit: DoseUnit;
  route: AdministrationRoute;
  frequency: string;
  duration: string;
};

export type SavedMedication = Medication & { id: string; position: number };

export type PrescriptionUser = { id: string; name: string };

export type Prescription = {
  id: string;
  generalIndications: string | null;
  observations: string | null;
  issuedAt: string;
  issuedAtLabel: string;
  issuedBy: PrescriptionUser | null;
  updatedAt: string | null;
  updatedAtLabel: string | null;
  updatedBy: PrescriptionUser | null;
  items: SavedMedication[];
};

export type PrescriptionView = {
  appointmentId: string;
  appointmentStatus: string;
  editable: boolean;
  readOnlyReason: string | null;
  clinicalAttentionId: string | null;
  patient: { id: string; name: string };
  client: { id: string; name: string };
  prescription: Prescription | null;
};

export type SavePrescriptionDraft = {
  generalIndications?: string;
  observations?: string;
  items: Medication[];
};
