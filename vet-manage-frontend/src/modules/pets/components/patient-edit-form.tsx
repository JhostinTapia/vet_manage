import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { apiFieldErrors, generalMessage } from '../../../common/validation/form-errors';
import { ApiError } from '../../../infrastructure/api/http-client';
import {
  MAX_PATIENT_AGE_YEARS,
  sanitizeMeasureInput,
  toPatientEditInput,
  validatePatientChanges,
  validatePatientField,
} from '../schemas/patient';
import type { PatientEditInput } from '../schemas/patient';
import { GENDER_LABELS, REPRODUCTIVE_STATUS_LABELS } from '../types';
import type { Gender, PatientChanges, PatientSearchItem, ReproductiveStatus, SpeciesOption } from '../types';
import { formatPatientAge } from '../utils/patient-age';

type EditField = keyof PatientEditInput;
type EditErrors = Partial<Record<EditField, string>>;

interface PatientEditFormProps {
  formId?: string;
  patient: PatientSearchItem;
  species: SpeciesOption[];
  speciesLoading?: boolean;
  loadBreeds: (speciesId: string) => Promise<SpeciesOption[]>;
  // Recibe solo los campos modificados; debe rechazar con el error de la API para mostrarlo.
  onSubmit: (changes: PatientChanges) => Promise<void>;
  onCancel?: () => void;
  isLoading?: boolean;
}

const FIELDS = new Set<string>(['name', 'speciesId', 'breedId', 'gender', 'birthDate', 'weightKg', 'heightCm', 'reproductiveStatus', 'color']);
const GENDERS: readonly Gender[] = ['MALE', 'FEMALE'];
const REPRODUCTIVE_STATUSES: readonly ReproductiveStatus[] = ['STERILIZED', 'NOT_STERILIZED', 'UNKNOWN'];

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

function oldestAllowedIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear() - MAX_PATIENT_AGE_YEARS;
  const lastDay = new Date(y, now.getMonth() + 1, 0).getDate();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(Math.min(now.getDate(), lastDay)).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Agrega la opción actual si ya no está en la lista de activas (especie o raza inactivada después del registro).
const withCurrent = (options: SpeciesOption[], current: SpeciesOption) =>
  options.some((option) => option.id === current.id) ? options : [{ ...current, name: `${current.name} (inactiva)` }, ...options];

// Edición de los datos del paciente (HU-08): el código y el cliente se muestran en solo lectura.
export function PatientEditForm({
  formId,
  patient,
  species,
  speciesLoading = false,
  loadBreeds,
  onSubmit,
  onCancel,
  isLoading = false,
}: PatientEditFormProps) {
  const [initial] = useState(() => toPatientEditInput(patient));
  const [form, setForm] = useState<PatientEditInput>(initial);
  const [breeds, setBreeds] = useState<SpeciesOption[]>([]);
  const [breedsLoading, setBreedsLoading] = useState(true);
  const [errors, setErrors] = useState<EditErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  // Especie de la última carga de razas, para ignorar respuestas que lleguen tarde.
  const latestSpecies = useRef('');

  const fetchBreeds = useCallback((speciesId: string) => {
    latestSpecies.current = speciesId;
    loadBreeds(speciesId)
      .then((found) => { if (latestSpecies.current === speciesId) setBreeds(found); })
      .catch(() => { if (latestSpecies.current === speciesId) setBreeds([]); })
      .finally(() => { if (latestSpecies.current === speciesId) setBreedsLoading(false); });
  }, [loadBreeds]);

  // Al abrir se cargan las razas de la especie actual (breedsLoading ya empieza en true).
  useEffect(() => {
    fetchBreeds(initial.speciesId);
  }, [fetchBreeds, initial.speciesId]);

  const update = (field: EditField, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field]) return current;
      return { ...current, [field]: validatePatientField(field, value) };
    });
  };

  const validateOnBlur = (field: EditField) => {
    setErrors((current) => ({ ...current, [field]: validatePatientField(field, form[field]) }));
  };

  const changeSpecies = (speciesId: string) => {
    setForm((current) => ({ ...current, speciesId, breedId: '' }));
    setErrors((current) => ({ ...current, speciesId: undefined, breedId: undefined }));
    setBreeds([]);
    latestSpecies.current = speciesId;
    setBreedsLoading(Boolean(speciesId));
    if (speciesId) fetchBreeds(speciesId);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const validation = validatePatientChanges(initial, form);
    if (!validation.valid) {
      setErrors(validation.errors);
      // Un error de un solo campo se muestra bajo ese campo, sin repetirlo como mensaje general.
      setFormError(generalMessage(validation.errors, validation.message));
      return;
    }

    setErrors({});
    setFormError(null);
    try {
      await onSubmit(validation.changes);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'No se pudo actualizar el paciente';
      if (cause instanceof ApiError) {
        // Bajo el campo si el API señala uno solo; si señala varios (p. ej., un duplicado), solo como mensaje general.
        const fieldErrors = apiFieldErrors<EditField>(cause.errors, FIELDS, message);
        setErrors(fieldErrors);
        setFormError(generalMessage(fieldErrors, message));
      } else {
        setFormError(message);
      }
    }
  };

  const speciesOptions = withCurrent(species, patient.species);
  const breedOptions = form.speciesId === patient.species.id ? withCurrent(breeds, patient.breed) : breeds;
  const busy = isLoading;

  return (
    <form id={formId} className="patient-edit-form" onSubmit={handleSubmit} noValidate>
      <dl className="patient-edit-readonly">
        <div>
          <dt>Código</dt>
          <dd className="vm-table__num">{patient.code}</dd>
        </div>
        <div>
          <dt>Propietario</dt>
          <dd>{patient.client.firstName} {patient.client.lastName} · <span className="vm-table__num">{patient.client.identification}</span></dd>
        </div>
      </dl>

      <div className="patient-edit-form__group">
        <div className="vm-field">
          <label className="patient-edit-form__label" htmlFor="edit-patient-name">
            Nombre<b className="vm-field__required"> *</b>
          </label>
          <input
            id="edit-patient-name"
            value={form.name}
            maxLength={100}
            disabled={busy}
            aria-invalid={Boolean(errors.name)}
            onChange={(event) => update('name', event.target.value)}
            onBlur={() => validateOnBlur('name')}
          />
          {errors.name && <small className="vm-field__error">{errors.name}</small>}
        </div>

        <div className="patient-edit-form__row-2">
          <div className="vm-field">
            <label className="patient-edit-form__label" htmlFor="edit-patient-species">
              Especie<b className="vm-field__required"> *</b>
            </label>
            <select
              id="edit-patient-species"
              value={form.speciesId}
              disabled={busy || speciesLoading}
              aria-invalid={Boolean(errors.speciesId)}
              onChange={(event) => changeSpecies(event.target.value)}
              onBlur={() => validateOnBlur('speciesId')}
            >
              <option value="">{speciesLoading ? 'Cargando especies...' : 'Selecciona una especie'}</option>
              {speciesOptions.map((option) => (
                <option key={option.id} value={option.id}>{option.name}</option>
              ))}
            </select>
            {errors.speciesId && <small className="vm-field__error">{errors.speciesId}</small>}
          </div>

          <div className="vm-field">
            <label className="patient-edit-form__label" htmlFor="edit-patient-breed">
              Raza<b className="vm-field__required"> *</b>
            </label>
            <select
              id="edit-patient-breed"
              value={form.breedId}
              disabled={busy || !form.speciesId || breedsLoading}
              aria-invalid={Boolean(errors.breedId)}
              onChange={(event) => update('breedId', event.target.value)}
              onBlur={() => validateOnBlur('breedId')}
            >
              <option value="">{breedsLoading ? 'Cargando razas...' : 'Selecciona una raza'}</option>
              {breedOptions.map((option) => (
                <option key={option.id} value={option.id}>{option.name}</option>
              ))}
            </select>
            {errors.breedId && <small className="vm-field__error">{errors.breedId}</small>}
          </div>
        </div>

        <div className="patient-edit-form__row-2">
          <div className="vm-field">
            <span className="patient-edit-form__label">
              Sexo<b className="vm-field__required"> *</b>
            </span>
            <div className="patient-edit-pills" role="radiogroup" aria-label="Sexo" aria-invalid={Boolean(errors.gender)}>
              {GENDERS.map((option) => (
                <button
                  key={option}
                  type="button"
                  role="radio"
                  aria-checked={form.gender === option}
                  disabled={busy}
                  onClick={() => update('gender', option)}
                >
                  {GENDER_LABELS[option]}
                </button>
              ))}
            </div>
            {errors.gender && <small className="vm-field__error">{errors.gender}</small>}
          </div>

          <div className="vm-field">
            <label className="patient-edit-form__label" htmlFor="edit-patient-birth-date">
              Fecha de nacimiento<b className="vm-field__required"> *</b>
            </label>
            <input
              id="edit-patient-birth-date"
              type="date"
              value={dmyToIso(form.birthDate)}
              min={oldestAllowedIsoDate()}
              max={todayIsoDate()}
              disabled={busy}
              aria-invalid={Boolean(errors.birthDate)}
              onChange={(event) => update('birthDate', isoToDmy(event.target.value))}
              onBlur={() => validateOnBlur('birthDate')}
            />
            {errors.birthDate ? (
              <small className="vm-field__error">{errors.birthDate}</small>
            ) : form.birthDate ? (
              <small className="vm-field__hint">{formatPatientAge(form.birthDate)}</small>
            ) : null}
          </div>
        </div>

        <div className="vm-field">
          <span className="patient-edit-form__label">
            Estado reproductivo<b className="vm-field__required"> *</b>
          </span>
          <div
            className="patient-edit-pills"
            role="radiogroup"
            aria-label="Estado reproductivo"
            aria-invalid={Boolean(errors.reproductiveStatus)}
          >
            {REPRODUCTIVE_STATUSES.map((option) => (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={form.reproductiveStatus === option}
                disabled={busy}
                onClick={() => update('reproductiveStatus', option)}
              >
                {REPRODUCTIVE_STATUS_LABELS[option]}
              </button>
            ))}
          </div>
          {errors.reproductiveStatus && <small className="vm-field__error">{errors.reproductiveStatus}</small>}
        </div>

        <div className="vm-field">
          <label className="patient-edit-form__label" htmlFor="edit-patient-color">
            Color o señas particulares <span className="patient-field__optional">(opcional)</span>
          </label>
          <input
            id="edit-patient-color"
            value={form.color}
            maxLength={50}
            placeholder="Ej. Café con blanco"
            disabled={busy}
            aria-invalid={Boolean(errors.color)}
            onChange={(event) => update('color', event.target.value)}
            onBlur={() => validateOnBlur('color')}
          />
          {errors.color && <small className="vm-field__error">{errors.color}</small>}
        </div>

        <div className="patient-edit-form__divider" />

        <div className="patient-edit-form__row-2">
          <div className="vm-field">
            <label className="patient-edit-form__label" htmlFor="edit-patient-weight">
              Peso<b className="vm-field__required"> *</b>
            </label>
            <div className="patient-edit-unit-input">
              <input
                id="edit-patient-weight"
                value={form.weightKg}
                inputMode="decimal"
                placeholder="Ej. 12.5"
                disabled={busy}
                aria-invalid={Boolean(errors.weightKg)}
                onChange={(event) => update('weightKg', sanitizeMeasureInput(event.target.value))}
                onBlur={() => validateOnBlur('weightKg')}
              />
              <span className="patient-edit-unit" aria-hidden="true">kg</span>
            </div>
            {errors.weightKg && <small className="vm-field__error">{errors.weightKg}</small>}
          </div>

          <div className="vm-field">
            <label className="patient-edit-form__label" htmlFor="edit-patient-height">
              Talla<b className="vm-field__required"> *</b>
            </label>
            <div className="patient-edit-unit-input">
              <input
                id="edit-patient-height"
                value={form.heightCm}
                inputMode="decimal"
                placeholder="Ej. 45"
                disabled={busy}
                aria-invalid={Boolean(errors.heightCm)}
                onChange={(event) => update('heightCm', sanitizeMeasureInput(event.target.value))}
                onBlur={() => validateOnBlur('heightCm')}
              />
              <span className="patient-edit-unit" aria-hidden="true">cm</span>
            </div>
            {errors.heightCm && <small className="vm-field__error">{errors.heightCm}</small>}
          </div>
        </div>
      </div>

      {formError && <p className="field-error patient-form__error" role="alert">{formError}</p>}

      {!formId && onCancel && (
        <div className="patient-form__actions">
          <button type="button" className="vm-btn vm-btn--secondary" onClick={onCancel} disabled={busy}>Cancelar</button>
          <button type="submit" className="vm-btn vm-btn--primary" disabled={busy}>
            {busy ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      )}
    </form>
  );
}
