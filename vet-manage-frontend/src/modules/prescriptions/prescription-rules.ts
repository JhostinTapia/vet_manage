import type { AdministrationRoute, DoseUnit, Medication } from './types';

// Mismas reglas y mensajes que la API (HU-34).
export const PRESCRIPTION_LIMITS = {
  items: 20,
  nameMin: 2,
  nameMax: 100,
  presentationMax: 60,
  concentrationMax: 50,
  frequencyMax: 60,
  durationMax: 60,
  indicationsMax: 100,
  observationsMax: 100,
} as const;

export const PRESCRIPTION_MESSAGES = {
  saved: 'Receta médica guardada exitosamente',
  itemsRequired: 'Agregue al menos un medicamento a la receta',
  itemsLimit: 'La receta admite como máximo 20 medicamentos',
  nameRequired: 'El nombre del medicamento es obligatorio',
  nameLength: 'El nombre del medicamento debe tener entre 2 y 100 caracteres',
  presentationRequired: 'La presentación del medicamento es obligatoria',
  presentationLength: 'La presentación debe tener máximo 60 caracteres',
  concentrationLength: 'La concentración debe tener máximo 50 caracteres',
  doseRequired: 'La dosis es obligatoria',
  doseInvalid: 'La dosis debe ser un número mayor a cero con máximo 2 decimales',
  doseUnitRequired: 'Seleccione la unidad de medida de la dosis',
  routeRequired: 'Seleccione la vía de administración',
  frequencyRequired: 'La frecuencia es obligatoria',
  frequencyLength: 'La frecuencia debe tener máximo 60 caracteres',
  durationRequired: 'La duración del tratamiento es obligatoria',
  durationLength: 'La duración del tratamiento debe tener máximo 60 caracteres',
  indicationsLength: 'Las indicaciones generales deben tener máximo 100 caracteres',
  observationsLength: 'Las observaciones deben tener máximo 100 caracteres',
  // HU-36
  pdfIncomplete: 'La receta debe tener al menos un medicamento y sus instrucciones completas para generar el PDF',
  pdfUnsaved: 'Guarde los cambios de la receta antes de generar el PDF',
  pdfGenerated: 'Receta médica generada en PDF',
} as const;

export const DOSE_UNIT_LABELS: Record<DoseUnit, string> = {
  MG: 'mg',
  MCG: 'mcg',
  G: 'g',
  ML: 'ml',
  UI: 'UI',
  TABLET: 'tableta(s)',
  CAPSULE: 'cápsula(s)',
  DROP: 'gota(s)',
  DOSE: 'dosis',
};

export const ROUTE_LABELS: Record<AdministrationRoute, string> = {
  ORAL: 'Oral',
  SUBCUTANEOUS: 'Subcutánea',
  INTRAMUSCULAR: 'Intramuscular',
  INTRAVENOUS: 'Intravenosa',
  TOPICAL: 'Tópica',
  OPHTHALMIC: 'Oftálmica',
  OTIC: 'Ótica',
  RECTAL: 'Rectal',
  INHALED: 'Inhalatoria',
};

export const PRESENTATION_SUGGESTIONS = [
  'Tabletas',
  'Cápsulas',
  'Suspensión oral',
  'Jarabe',
  'Solución inyectable',
  'Gotas',
  'Crema',
  'Pomada',
  'Spray',
];

export type MedicationForm = {
  medicationName: string;
  presentation: string;
  concentration: string;
  doseAmount: string;
  doseUnit: DoseUnit | '';
  route: AdministrationRoute | '';
  frequency: string;
  duration: string;
};

export type MedicationErrors = Partial<Record<keyof MedicationForm, string>>;

export const emptyMedicationForm: MedicationForm = {
  medicationName: '',
  presentation: '',
  concentration: '',
  doseAmount: '',
  doseUnit: '',
  route: '',
  frequency: '',
  duration: '',
};

const DOSE_PATTERN = /^\d{1,6}(?:[.,]\d{1,2})?$/;

const clean = (value: string) => value.trim().replace(/\s+/g, ' ');

function lengthError(value: string, max: number, required: string, length: string, min = 1) {
  if (!value) return required;
  return value.length < min || value.length > max ? length : undefined;
}

export function validateMedicationForm(form: MedicationForm): { errors: MedicationErrors; value: Medication | null } {
  const M = PRESCRIPTION_MESSAGES;
  const L = PRESCRIPTION_LIMITS;
  const medicationName = clean(form.medicationName);
  const presentation = clean(form.presentation);
  const concentration = form.concentration.trim();
  const frequency = clean(form.frequency);
  const duration = clean(form.duration);
  const dose = form.doseAmount.trim();
  const doseAmount = Number(dose.replace(',', '.'));

  const errors: MedicationErrors = {
    medicationName: lengthError(medicationName, L.nameMax, M.nameRequired, M.nameLength, L.nameMin),
    presentation: lengthError(presentation, L.presentationMax, M.presentationRequired, M.presentationLength),
    concentration: concentration.length > L.concentrationMax ? M.concentrationLength : undefined,
    doseAmount: !dose ? M.doseRequired : !DOSE_PATTERN.test(dose) || !(doseAmount > 0) ? M.doseInvalid : undefined,
    doseUnit: form.doseUnit ? undefined : M.doseUnitRequired,
    route: form.route ? undefined : M.routeRequired,
    frequency: lengthError(frequency, L.frequencyMax, M.frequencyRequired, M.frequencyLength),
    duration: lengthError(duration, L.durationMax, M.durationRequired, M.durationLength),
  };
  const present = Object.fromEntries(Object.entries(errors).filter(([, message]) => message)) as MedicationErrors;
  if (Object.keys(present).length > 0 || !form.doseUnit || !form.route) return { errors: present, value: null };

  return {
    errors: {},
    value: {
      medicationName,
      presentation,
      concentration: concentration || null,
      doseAmount,
      doseUnit: form.doseUnit,
      route: form.route,
      frequency,
      duration,
    },
  };
}

export function toMedicationForm(medication: Medication): MedicationForm {
  return {
    medicationName: medication.medicationName,
    presentation: medication.presentation,
    concentration: medication.concentration ?? '',
    doseAmount: String(medication.doseAmount),
    doseUnit: medication.doseUnit,
    route: medication.route,
    frequency: medication.frequency,
    duration: medication.duration,
  };
}

export function formatDose(medication: Pick<Medication, 'doseAmount' | 'doseUnit'>) {
  const amount = medication.doseAmount.toLocaleString('es-EC', { maximumFractionDigits: 2 });
  return `${amount} ${DOSE_UNIT_LABELS[medication.doseUnit]}`;
}

// Fecha y hora local en formato DD-MM-AAAA HH:mm.
export function dateTimeLabel(date: Date) {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(date.getDate())}-${pad(date.getMonth() + 1)}-${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

// Nombre del archivo PDF: receta-<paciente>-<DDMMAAAA>.pdf (HU-36).
export function prescriptionFileName(patientName: string, issuedAtLabel: string) {
  const slug = patientName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const date = issuedAtLabel.split(' ')[0].replace(/-/g, '');
  return `receta-${slug || 'paciente'}-${date}.pdf`;
}

// Una receta se imprime solo si todos sus medicamentos tienen las instrucciones completas (HU-36, Esc. 2).
export function isPrintable(items: Medication[]) {
  return (
    items.length > 0 &&
    items.every((item) => item.doseAmount > 0 && item.doseUnit && item.route && item.frequency.trim() && item.duration.trim())
  );
}
