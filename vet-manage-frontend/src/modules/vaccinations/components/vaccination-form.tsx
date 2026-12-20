import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { CheckIcon } from '../../../common/components/icons';
import { apiFieldErrors, generalMessage } from '../../../common/validation/form-errors';
import { ApiError } from '../../../infrastructure/api/http-client';
import {
  emptyVaccinationForm,
  formatWeight,
  OBSERVATIONS_MAX,
  VACCINE_SELECTOR_PENDING_NOTICE,
  validateVaccination,
  type VaccinationField,
  type VaccinationFieldErrors,
  type VaccinationFormInput,
  isDoseDraft,
} from '../schemas/vaccination';
import { vaccinationsApi } from '../services/vaccinations-api';
import type { RegisterVaccinationDraft, VaccineOption } from '../types';

const FIELDS = new Set<string>(Object.keys(emptyVaccinationForm));

function dmyToIso(dmy: string): string {
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(dmy.trim());
  return match ? `${match[3]}-${match[2]}-${match[1]}` : '';
}

function isoToDmy(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  return match ? `${match[3]}-${match[2]}-${match[1]}` : '';
}

function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysFromDmy(baseDmy: string, days: number): string {
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(baseDmy.trim());
  const base = match ? new Date(Number(match[3]), Number(match[2]) - 1, Number(match[1])) : new Date();
  const next = new Date(base.getFullYear(), base.getMonth(), base.getDate() + days);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(next.getDate())}-${pad(next.getMonth() + 1)}-${next.getFullYear()}`;
}

type Props = {
  patientId: string;
  patientName: string;
  birthDate: string;
  weightKg: number;
  // Debe rechazar con el error de la API para mostrarlo en el formulario.
  onSubmit: (draft: RegisterVaccinationDraft) => Promise<void>;
  onCancel: () => void;
};

// Registro de vacunación (HU-21). El responsable y la fecha de registro los pone el servidor.
export function VaccinationForm({ patientId, patientName, birthDate, weightKg, onSubmit, onCancel }: Props) {
  const [form, setForm] = useState<VaccinationFormInput>(emptyVaccinationForm);
  const [errors, setErrors] = useState<VaccinationFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [vaccines, setVaccines] = useState<VaccineOption[]>([]);
  const [vaccinesState, setVaccinesState] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    let active = true;
    vaccinationsApi
      .listVaccines(patientId)
      .then((found) => {
        if (!active) return;
        setVaccines(found);
        setVaccinesState('ready');
      })
      .catch(() => { if (active) setVaccinesState('error'); });
    return () => { active = false; };
  }, [patientId]);

  const update = (field: VaccinationField, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const laboratory = vaccines.find((vaccine) => vaccine.id === form.vaccineId)?.laboratory ?? '';

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const validation = validateVaccination(form, birthDate);
    if (!validation.valid) {
      setErrors(validation.errors);
      // Un error de un solo campo se muestra bajo ese campo, sin repetirlo como mensaje general.
      setFormError(generalMessage(validation.errors, validation.message));
      return;
    }
    setErrors({});
    setFormError(null);
    setSaving(true);
    try {
      await onSubmit(validation.value);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'No se pudo registrar la vacunación';
      if (cause instanceof ApiError) {
        // Bajo el campo si el API señala uno solo; si señala varios (p. ej., un duplicado), solo como mensaje general.
        const fieldErrors = apiFieldErrors<VaccinationField>(cause.errors, FIELDS, message);
        setErrors(fieldErrors);
        setFormError(generalMessage(fieldErrors, message));
      } else {
        setFormError(message);
      }
      setSaving(false);
    }
  };

  return (
    <form className="vaccination-form" onSubmit={(event) => void handleSubmit(event)} noValidate aria-label="Registrar vacunación">
      <div className="vaccination-form__patient-strip">
        <span>{patientName}</span>
        <span className="vaccination-form__weight">Peso vigente: {formatWeight(weightKg)}</span>
      </div>

      <div className="vaccination-form__grid">
        <FormField id="vaccination-application-date" label="Fecha de aplicación" required error={errors.applicationDate}>
          <input
            id="vaccination-application-date"
            type="date"
            value={dmyToIso(form.applicationDate)}
            max={todayIsoDate()}
            disabled={saving}
            aria-invalid={Boolean(errors.applicationDate)}
            onChange={(event) => update('applicationDate', isoToDmy(event.target.value))}
          />
        </FormField>

        <FormField id="vaccination-vaccine" label="Vacuna" required error={errors.vaccineId}>
          <select
            id="vaccination-vaccine"
            value={form.vaccineId}
            disabled={saving || vaccinesState !== 'ready'}
            aria-invalid={Boolean(errors.vaccineId)}
            onChange={(event) => update('vaccineId', event.target.value)}
          >
            <option value="">
              {vaccinesState === 'loading' ? 'Cargando vacunas...' : vaccinesState === 'error' ? 'No se pudieron cargar las vacunas' : 'Selecciona una vacuna'}
            </option>
            {vaccines.map((vaccine) => <option key={vaccine.id} value={vaccine.id}>{vaccine.name}</option>)}
          </select>
        </FormField>

        <FormField id="vaccination-laboratory" label="Laboratorio" required wide>
          <input
            id="vaccination-laboratory"
            value={laboratory}
            readOnly
            placeholder="Se completa con la vacuna"
            className="vaccination-form__readonly-input"
          />
        </FormField>

        <p className="vaccination-form__pending" role="note">{VACCINE_SELECTOR_PENDING_NOTICE}</p>

        <FormField id="vaccination-lot" label="Lote" required error={errors.lot}>
          <input
            id="vaccination-lot"
            value={form.lot}
            maxLength={20}
            placeholder="Ej. A123"
            disabled={saving}
            aria-invalid={Boolean(errors.lot)}
            onChange={(event) => update('lot', event.target.value)}
          />
        </FormField>

        <FormField id="vaccination-dose" label="Dosis" required error={errors.dose}>
          <input
            id="vaccination-dose"
            value={form.dose}
            placeholder="Ej. 1 ml"
            disabled={saving}
            aria-invalid={Boolean(errors.dose)}
            onChange={(event) => { if (isDoseDraft(event.target.value)) update('dose', event.target.value); }}
          />
        </FormField>

        <FormField id="vaccination-next-dose" label="Próxima vacuna" optional error={errors.nextDoseDate} wide>
          <input
            id="vaccination-next-dose"
            type="date"
            value={dmyToIso(form.nextDoseDate)}
            disabled={saving}
            aria-invalid={Boolean(errors.nextDoseDate)}
            onChange={(event) => update('nextDoseDate', isoToDmy(event.target.value))}
          />
          <div className="vaccination-form__chips">
            <button
              type="button"
              className="vaccination-form__chip"
              disabled={saving}
              onClick={() => update('nextDoseDate', addDaysFromDmy(form.applicationDate, 21))}
            >
              + 21 días
            </button>
            <button
              type="button"
              className="vaccination-form__chip"
              disabled={saving}
              onClick={() => update('nextDoseDate', addDaysFromDmy(form.applicationDate, 365))}
            >
              + 1 año
            </button>
          </div>
        </FormField>

        <FormField id="vaccination-observations" label="Observaciones" optional error={errors.observations} wide>
          <textarea
            id="vaccination-observations"
            value={form.observations}
            rows={3}
            maxLength={OBSERVATIONS_MAX}
            placeholder="Reacciones, sitio de aplicación o notas adicionales"
            disabled={saving}
            aria-invalid={Boolean(errors.observations)}
            onChange={(event) => update('observations', event.target.value)}
          />
        </FormField>
      </div>

      {formError && <p className="vm-field__error" role="alert">{formError}</p>}

      <div className="vaccination-form__actions">
        <button type="button" className="vm-btn vm-btn--secondary" onClick={onCancel} disabled={saving}>Cancelar</button>
        <button type="submit" className="vm-btn vm-btn--primary" disabled={saving}>
          <CheckIcon size={15} />
          {saving ? 'Guardando…' : 'Guardar'}
        </button>
      </div>
    </form>
  );
}

export function FormField({ id, label, required, optional, error, wide, children }: {
  id: string; label: string; required?: boolean; optional?: boolean; error?: string; wide?: boolean; children: ReactNode;
}) {
  return (
    <div className={`vm-field${wide ? ' vaccination-form__wide' : ''}`}>
      <label className="vaccination-form__label" htmlFor={id}>
        {label}{required && <b className="vm-field__required"> *</b>}{optional && <span className="vaccination-form__optional"> (opcional)</span>}
      </label>
      {children}
      {error && <small className="vm-field__error">{error}</small>}
    </div>
  );
}
