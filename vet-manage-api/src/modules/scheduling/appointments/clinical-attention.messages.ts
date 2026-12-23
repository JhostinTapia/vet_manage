export const CLINICAL_ATTENTION_MESSAGES = {
  registered: 'Atención clínica registrada exitosamente',
  reasonRequired: 'La razón de cita es obligatoria',
  reasonLength: 'Limite de caracteres superado en Razón de cita',
  diagnosisRequired: 'El diagnóstico es obligatorio',
  diagnosisLength: 'El diagnóstico debe contener menos de 700 caracteres',
  observationsWords: 'Máximo 100 palabras',
  notInCourse: "Solo se puede registrar atención de una cita en estado 'En Curso'",
  mustBeConfirmed: "Solo se puede registrar atención de una cita en estado 'En Curso'",
  alreadyRegistered:
    "La cita ya tiene una atención registrada, puede 'Corregir' para modificarla",
  patientInactive: 'No es posible registrar atención de un paciente inactivo',
  clientInactive: 'No es posible registrar atención de un cliente inactivo',
  clinicalHistoryRequired:
    'Debe registrar la historia clínica del paciente antes de registrar la atención clínica',
  concurrency:
    'La atención fue modificada por otro usuario. Recargue la información',
  forbidden: 'No tiene permisos para registrar atenciones clínicas',
  notFound: 'La cita no existe',
} as const;
