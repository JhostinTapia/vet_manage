export const ATTENTION_LIMITS = {
  reasonMin: 10,
  reasonMax: 200,
  diagnosisMax: 700,
  observationsMax: 200,
  observationsWordsMax: 100,
} as const;

export const ATTENTION_MESSAGES = {
  reasonRequired: 'La razón de cita es obligatoria',
  reasonTooShort: 'El motivo de la consulta debe tener al menos 10 caracteres',
  reasonLength: 'Limite de caracteres superado en Razón de cita',
  diagnosisRequired: 'El diagnóstico es obligatorio',
  diagnosisLength: 'El diagnóstico debe contener menos de 700 caracteres',
  observationsWords: 'Máximo 100 palabras',
  reviewFields: 'Revise los campos obligatorios antes de guardar.',
  registered: 'Atención clínica registrada exitosamente',
  prescriptionUnsavedBlock: 'Guarde o descarte los cambios de la receta antes de finalizar la atención',
} as const;

export type AttentionFieldErrors = {
  reasonForVisit?: string;
  diagnosis?: string;
  observations?: string;
};

export function countWords(value: string): number {
  const trimmed = value.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

export function reasonError(value: string): string {
  const text = value.trim();
  if (!text) return ATTENTION_MESSAGES.reasonRequired;
  if (text.length < ATTENTION_LIMITS.reasonMin) return ATTENTION_MESSAGES.reasonTooShort;
  if (text.length > ATTENTION_LIMITS.reasonMax) return ATTENTION_MESSAGES.reasonLength;
  return '';
}

export function diagnosisError(value: string): string {
  const text = value.trim();
  if (!text) return ATTENTION_MESSAGES.diagnosisRequired;
  if (text.length > ATTENTION_LIMITS.diagnosisMax) return ATTENTION_MESSAGES.diagnosisLength;
  return '';
}

export function observationsError(value: string): string {
  const text = value.trim();
  if (!text) return '';
  if (countWords(text) > ATTENTION_LIMITS.observationsWordsMax || text.length > ATTENTION_LIMITS.observationsMax) {
    return ATTENTION_MESSAGES.observationsWords;
  }
  return '';
}

export function validateAttentionFields(input: {
  reasonForVisit: string;
  diagnosis: string;
  observations: string;
}): AttentionFieldErrors {
  return {
    reasonForVisit: reasonError(input.reasonForVisit),
    diagnosis: diagnosisError(input.diagnosis),
    observations: observationsError(input.observations),
  };
}

export function appointmentStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    PROGRAMADA: 'Programada',
    CONFIRMADA: 'Confirmada',
    EN_CURSO: 'En curso',
    FINALIZADA: 'Finalizada',
    CANCELADA: 'Cancelada',
    NO_ASISTIO: 'No asistió',
  };
  return labels[status] ?? status;
}
