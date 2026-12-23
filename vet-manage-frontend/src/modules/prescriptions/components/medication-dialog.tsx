import { useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  DOSE_UNIT_LABELS,
  emptyMedicationForm,
  PRESCRIPTION_LIMITS as L,
  PRESENTATION_SUGGESTIONS,
  ROUTE_LABELS,
  toMedicationForm,
  validateMedicationForm,
  type MedicationErrors,
  type MedicationForm,
} from '../prescription-rules';
import type { AdministrationRoute, DoseUnit, Medication } from '../types';

type Props = {
  open: boolean;
  initialMedication: Medication | null;
  onSubmit: (medication: Medication) => void;
  onCancel: () => void;
};

export function MedicationDialog({ open, initialMedication, onSubmit, onCancel }: Props) {
  if (!open) return null;
  const dialogKey = initialMedication
    ? `edit-${initialMedication.medicationName}-${initialMedication.presentation}-${initialMedication.doseAmount}`
    : 'new';
  return (
    <MedicationDialogContent
      key={dialogKey}
      initialMedication={initialMedication}
      onSubmit={onSubmit}
      onCancel={onCancel}
    />
  );
}

function sanitizeDoseInput(value: string): string {
  const cleaned = value.replace(/[^\d.,]/g, '');
  const match = /^(\d{0,4})([.,]\d{0,2})?/.exec(cleaned);
  return match ? `${match[1]}${match[2] ?? ''}` : '';
}

function MedicationDialogContent({
  initialMedication,
  onSubmit,
  onCancel,
}: {
  initialMedication: Medication | null;
  onSubmit: (medication: Medication) => void;
  onCancel: () => void;
}) {
  const isEditing = Boolean(initialMedication);
  const [form, setForm] = useState<MedicationForm>(() =>
    initialMedication ? toMedicationForm(initialMedication) : emptyMedicationForm,
  );
  const [formErrors, setFormErrors] = useState<MedicationErrors>({});

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCancel();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onCancel]);

  function updateField<K extends keyof MedicationForm>(name: K, value: MedicationForm[K]) {
    const next = { ...form, [name]: value };
    setForm(next);
    if (formErrors[name]) {
      const { errors } = validateMedicationForm(next);
      setFormErrors((current) => ({ ...current, [name]: errors[name] }));
    }
  }

  function validateOnBlur<K extends keyof MedicationForm>(name: K) {
    const { errors } = validateMedicationForm(form);
    setFormErrors((current) => ({ ...current, [name]: errors[name] }));
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const { errors, value } = validateMedicationForm(form);
    setFormErrors(errors);
    if (!value) return;
    onSubmit(value);
  }

  const fieldProps = (name: keyof MedicationForm) => ({
    id: `prescription-${name}`,
    'aria-invalid': formErrors[name] ? true : undefined,
    'aria-describedby': formErrors[name] ? `prescription-${name}-error` : undefined,
  });

  const fieldError = (name: keyof MedicationForm) =>
    formErrors[name] ? (
      <small id={`prescription-${name}-error`} className="vm-field__error">
        {formErrors[name]}
      </small>
    ) : null;

  return createPortal(
    <div className="vm-dialog-backdrop" role="presentation" onClick={onCancel}>
      <div
        className="vm-dialog rx-med-dialog vm-scope"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rx-med-dialog-title"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="rx-med-dialog__header">
          <span className="rx-med-dialog__rx" aria-hidden="true">Rx</span>
          <h2 id="rx-med-dialog-title">{isEditing ? 'Editar medicamento' : 'Agregar medicamento'}</h2>
          <button type="button" className="rx-med-dialog__close" aria-label="Cerrar" onClick={onCancel}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </header>

        <form className="rx-med-dialog__form" onSubmit={handleSubmit} noValidate>
          <div className="rx-med-dialog__grid">
            <div className="vm-field rx-col-8">
              <label className="rx-field-label" htmlFor="prescription-medicationName">
                Medicamento <span className="vm-field__required">*</span>
              </label>
              <input
                {...fieldProps('medicationName')}
                aria-label="Nombre del medicamento"
                value={form.medicationName}
                maxLength={L.nameMax + 20}
                onChange={(event) => updateField('medicationName', event.target.value)}
                onBlur={() => validateOnBlur('medicationName')}
                placeholder="Ej.: Amoxicilina"
                autoFocus
              />
              {fieldError('medicationName')}
            </div>

            <div className="vm-field rx-col-4">
              <label className="rx-field-label" htmlFor="prescription-concentration">
                Concentración
              </label>
              <input
                {...fieldProps('concentration')}
                value={form.concentration}
                maxLength={L.concentrationMax + 20}
                onChange={(event) => updateField('concentration', event.target.value)}
                onBlur={() => validateOnBlur('concentration')}
                placeholder="250 mg"
              />
              {fieldError('concentration')}
            </div>

            <div className="vm-field rx-col-6">
              <label className="rx-field-label" htmlFor="prescription-presentation">
                Presentación <span className="vm-field__required">*</span>
              </label>
              <input
                {...fieldProps('presentation')}
                list="prescription-presentations"
                value={form.presentation}
                maxLength={L.presentationMax + 20}
                onChange={(event) => updateField('presentation', event.target.value)}
                onBlur={() => validateOnBlur('presentation')}
                placeholder="Tabletas"
              />
              <datalist id="prescription-presentations">
                {PRESENTATION_SUGGESTIONS.map((option) => (
                  <option key={option} value={option} />
                ))}
              </datalist>
              {fieldError('presentation')}
            </div>

            <div className="vm-field rx-col-6">
              <label className="rx-field-label" htmlFor="prescription-route">
                Vía <span className="vm-field__required">*</span>
              </label>
              <select
                {...fieldProps('route')}
                aria-label="Vía de administración"
                value={form.route}
                onChange={(event) => updateField('route', event.target.value as AdministrationRoute | '')}
                onBlur={() => validateOnBlur('route')}
              >
                <option value="">Seleccione</option>
                {Object.entries(ROUTE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              {fieldError('route')}
            </div>

            <div className="vm-field rx-col-6">
              <label className="rx-field-label" htmlFor="prescription-doseAmount">
                Dosis <span className="vm-field__required">*</span>
              </label>
              <div className="rx-dose-inline">
                <input
                  {...fieldProps('doseAmount')}
                  className="rx-dose-input"
                  inputMode="decimal"
                  value={form.doseAmount}
                  onChange={(event) => updateField('doseAmount', sanitizeDoseInput(event.target.value))}
                  onBlur={() => validateOnBlur('doseAmount')}
                  placeholder="1"
                />
                <select
                  {...fieldProps('doseUnit')}
                  aria-label="Unidad de medida"
                  value={form.doseUnit}
                  onChange={(event) => updateField('doseUnit', event.target.value as DoseUnit | '')}
                  onBlur={() => validateOnBlur('doseUnit')}
                >
                  <option value="">Unidad</option>
                  {Object.entries(DOSE_UNIT_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              {fieldError('doseAmount') ?? fieldError('doseUnit')}
            </div>

            <div className="vm-field rx-col-6">
              <label className="rx-field-label" htmlFor="prescription-frequency">
                Frecuencia <span className="vm-field__required">*</span>
              </label>
              <input
                {...fieldProps('frequency')}
                value={form.frequency}
                maxLength={L.frequencyMax + 20}
                onChange={(event) => updateField('frequency', event.target.value)}
                onBlur={() => validateOnBlur('frequency')}
                placeholder="Cada 12 horas"
              />
              {fieldError('frequency')}
            </div>

            <div className="vm-field rx-col-6">
              <label className="rx-field-label" htmlFor="prescription-duration">
                Duración <span className="vm-field__required">*</span>
              </label>
              <input
                {...fieldProps('duration')}
                aria-label="Duración del tratamiento"
                value={form.duration}
                maxLength={L.durationMax + 20}
                onChange={(event) => updateField('duration', event.target.value)}
                onBlur={() => validateOnBlur('duration')}
                placeholder="7 días"
              />
              {fieldError('duration')}
            </div>
          </div>

          <footer className="rx-med-dialog__footer">
            <button type="button" className="vm-btn vm-btn--secondary" onClick={onCancel}>
              Cancelar
            </button>
            <button type="submit" className="vm-btn vm-btn--primary">
              {isEditing ? 'Actualizar' : 'Agregar'}
            </button>
          </footer>
        </form>
      </div>
    </div>,
    document.body,
  );
}
