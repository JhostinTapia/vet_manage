import { ApiException } from '../../../common/errors/api-exception.js';

// Reglas de la receta médica (HU-34). Los mensajes se muestran tal cual en la UI.
export const PRESCRIPTION_MESSAGES = {
  found: 'Receta médica',
  saved: 'Receta médica guardada exitosamente',
  itemsRequired: 'Agregue al menos un medicamento a la receta',
  itemsInvalid: 'El listado de medicamentos no es válido',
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
  readOnly: 'La receta no se puede modificar porque la atención clínica está finalizada',
  notInCourse: "Solo se puede registrar la receta de una atención clínica en estado 'En Curso'",
  notFound: 'La cita no existe',
  // HU-36
  pdfIncomplete: 'La receta debe tener al menos un medicamento y sus instrucciones completas para generar el PDF',
} as const;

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
  // Decimal(8, 2)
  doseMax: 999999.99,
} as const;

export const DOSE_UNITS = ['MG', 'MCG', 'G', 'ML', 'UI', 'TABLET', 'CAPSULE', 'DROP', 'DOSE'] as const;
export type DoseUnit = (typeof DOSE_UNITS)[number];

export const ADMINISTRATION_ROUTES = [
  'ORAL',
  'SUBCUTANEOUS',
  'INTRAMUSCULAR',
  'INTRAVENOUS',
  'TOPICAL',
  'OPHTHALMIC',
  'OTIC',
  'RECTAL',
  'INHALED',
] as const;
export type AdministrationRoute = (typeof ADMINISTRATION_ROUTES)[number];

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

export type PrescriptionItemInput = {
  medicationName: string;
  presentation: string;
  concentration: string | null;
  doseAmount: number;
  doseUnit: DoseUnit;
  route: AdministrationRoute;
  frequency: string;
  duration: string;
};

export type PrescriptionInput = {
  generalIndications: string | null;
  observations: string | null;
  items: PrescriptionItemInput[];
};

const DOSE_PATTERN = /^\d{1,6}(?:[.,]\d{1,2})?$/;

const text = (value: unknown) => (typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '');

const invalid = (message: string, field: string, code: string) => new ApiException(message, 400, [field], code);

function optionalText(value: unknown, max: number, message: string, field: string, code: string) {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') throw invalid(message, field, code);
  const normalized = value.trim();
  if (normalized.length > max) throw invalid(message, field, code);
  return normalized || null;
}

function requiredText(
  value: unknown,
  field: string,
  { max, min = 1, required, length }: { max: number; min?: number; required: string; length: string },
) {
  const normalized = text(value);
  if (!normalized) throw invalid(required, field, 'PRESCRIPTION_FIELD_REQUIRED');
  if (normalized.length < min || normalized.length > max) throw invalid(length, field, 'PRESCRIPTION_FIELD_LENGTH');
  return normalized;
}

export function parseDoseAmount(value: unknown): number | null {
  if (value === undefined || value === null || value === '') return null;
  const raw = typeof value === 'number' ? String(value) : typeof value === 'string' ? value.trim() : '';
  if (!DOSE_PATTERN.test(raw)) return Number.NaN;
  const amount = Number(raw.replace(',', '.'));
  return amount > 0 && amount <= PRESCRIPTION_LIMITS.doseMax ? amount : Number.NaN;
}

function validateItem(value: unknown, index: number): PrescriptionItemInput {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw invalid(PRESCRIPTION_MESSAGES.itemsInvalid, `items.${index}`, 'PRESCRIPTION_ITEMS_INVALID');
  }
  const item = value as Record<string, unknown>;
  const field = (name: string) => `items.${index}.${name}`;
  const M = PRESCRIPTION_MESSAGES;
  const L = PRESCRIPTION_LIMITS;

  const medicationName = requiredText(item.medicationName, field('medicationName'), {
    min: L.nameMin,
    max: L.nameMax,
    required: M.nameRequired,
    length: M.nameLength,
  });
  const presentation = requiredText(item.presentation, field('presentation'), {
    max: L.presentationMax,
    required: M.presentationRequired,
    length: M.presentationLength,
  });
  const concentration = optionalText(
    item.concentration,
    L.concentrationMax,
    M.concentrationLength,
    field('concentration'),
    'PRESCRIPTION_FIELD_LENGTH',
  );

  const doseAmount = parseDoseAmount(item.doseAmount);
  if (doseAmount === null) throw invalid(M.doseRequired, field('doseAmount'), 'PRESCRIPTION_FIELD_REQUIRED');
  if (Number.isNaN(doseAmount)) throw invalid(M.doseInvalid, field('doseAmount'), 'PRESCRIPTION_DOSE_INVALID');
  if (!DOSE_UNITS.includes(item.doseUnit as DoseUnit)) {
    throw invalid(M.doseUnitRequired, field('doseUnit'), 'PRESCRIPTION_FIELD_REQUIRED');
  }
  if (!ADMINISTRATION_ROUTES.includes(item.route as AdministrationRoute)) {
    throw invalid(M.routeRequired, field('route'), 'PRESCRIPTION_FIELD_REQUIRED');
  }

  const frequency = requiredText(item.frequency, field('frequency'), {
    max: L.frequencyMax,
    required: M.frequencyRequired,
    length: M.frequencyLength,
  });
  const duration = requiredText(item.duration, field('duration'), {
    max: L.durationMax,
    required: M.durationRequired,
    length: M.durationLength,
  });

  return {
    medicationName,
    presentation,
    concentration,
    doseAmount,
    doseUnit: item.doseUnit as DoseUnit,
    route: item.route as AdministrationRoute,
    frequency,
    duration,
  };
}

export function validatePrescription(body: {
  generalIndications?: unknown;
  observations?: unknown;
  items?: unknown;
}): PrescriptionInput {
  const M = PRESCRIPTION_MESSAGES;
  if (body.items === undefined || body.items === null) {
    throw invalid(M.itemsRequired, 'items', 'PRESCRIPTION_ITEMS_REQUIRED');
  }
  if (!Array.isArray(body.items)) throw invalid(M.itemsInvalid, 'items', 'PRESCRIPTION_ITEMS_INVALID');
  if (body.items.length === 0) throw invalid(M.itemsRequired, 'items', 'PRESCRIPTION_ITEMS_REQUIRED');
  if (body.items.length > PRESCRIPTION_LIMITS.items) throw invalid(M.itemsLimit, 'items', 'PRESCRIPTION_ITEMS_LIMIT');

  const items = body.items.map((item, index) => validateItem(item, index));
  const generalIndications = optionalText(
    body.generalIndications,
    PRESCRIPTION_LIMITS.indicationsMax,
    M.indicationsLength,
    'generalIndications',
    'PRESCRIPTION_FIELD_LENGTH',
  );
  const observations = optionalText(
    body.observations,
    PRESCRIPTION_LIMITS.observationsMax,
    M.observationsLength,
    'observations',
    'PRESCRIPTION_FIELD_LENGTH',
  );

  return { generalIndications, observations, items };
}

// Fecha y hora de la clínica en formato DD-MM-AAAA HH:mm.
export function clinicDateTime(date: Date) {
  const parts = new Intl.DateTimeFormat('es-EC', {
    timeZone: 'America/Guayaquil',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  return `${get('day')}-${get('month')}-${get('year')} ${get('hour')}:${get('minute')}`;
}
