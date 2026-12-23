import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PlusIcon } from '../../../common/components/icons';
import { useToast } from '../../../common/components/toast-context';
import { PageHeader, SidePanel } from '../../../common/ui';
import { apiFieldErrors, generalMessage } from '../../../common/validation/form-errors';
import { ApiError } from '../../../infrastructure/api/http-client';
import { useAuth } from '../../auth/auth-context';
import { ClientRegisterForm } from '../../clients/components/client-register-form';
import { BreedForm } from '../components/breed-form';
import { ClientPicker } from '../components/client-picker';
import { SpeciesForm } from '../components/species-form';
import {
  emptyPatientForm,
  MAX_PATIENT_AGE_YEARS,
  sanitizeMeasureInput,
  validatePatientDraft,
  validatePatientField,
  type PatientField,
  type PatientFieldErrors,
  type PatientFormInput,
} from '../schemas/patient';
import { breedApi } from '../services/breed.service';
import { patientApi } from '../services/patient.service';
import { speciesApi } from '../services/species.service';
import {
  GENDER_LABELS,
  REPRODUCTIVE_STATUS_LABELS,
  type ClientOption,
  type Gender,
  type RegisterBreedDraft,
  type RegisterSpeciesDraft,
  type ReproductiveStatus,
  type SpeciesOption,
} from '../types';
import { formatPatientAge } from '../utils/patient-age';
import './patient-register-page.css';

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

const FIELDS = new Set<string>(Object.keys(emptyPatientForm));
const GENDERS: readonly Gender[] = ['MALE', 'FEMALE'];
const REPRODUCTIVE_STATUSES: readonly ReproductiveStatus[] = ['STERILIZED', 'NOT_STERILIZED', 'UNKNOWN'];

export function PatientRegisterPage() {
  const navigate = useNavigate();
  const { hasPermission } = useAuth();
  const { showToast } = useToast();

  const canCreateSpecies = hasPermission('species:create');
  const canCreateBreed = hasPermission('breeds:create');
  const canCreateClient = hasPermission('clients:create');
  const canReadPets = hasPermission('pets:read');

  const [form, setForm] = useState<PatientFormInput>(emptyPatientForm);
  const [client, setClient] = useState<ClientOption | null>(null);
  const [species, setSpecies] = useState<SpeciesOption[]>([]);
  const [speciesLoading, setSpeciesLoading] = useState(true);
  const [breeds, setBreeds] = useState<SpeciesOption[]>([]);
  const [breedsLoading, setBreedsLoading] = useState(false);
  const [errors, setErrors] = useState<PatientFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [speciesPanelOpen, setSpeciesPanelOpen] = useState(false);
  const [breedPanelOpen, setBreedPanelOpen] = useState(false);
  const [clientPanelOpen, setClientPanelOpen] = useState(false);
  const [creatingSub, setCreatingSub] = useState(false);

  const latestSpecies = useRef('');

  useEffect(() => {
    let cancelled = false;
    speciesApi
      .listActiveSpecies()
      .then((loaded) => {
        if (!cancelled) setSpecies(loaded);
      })
      .catch((cause) => {
        if (!cancelled) {
          setSpecies([]);
          showToast(cause instanceof Error ? cause.message : 'No se pudieron cargar las especies', 'error');
        }
      })
      .finally(() => {
        if (!cancelled) setSpeciesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [showToast]);

  const searchClients = useCallback((term: string) => patientApi.searchActiveClients(term), []);

  const update = (field: PatientField, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field]) return current;
      return { ...current, [field]: validatePatientField(field, value) };
    });
  };

  const validateOnBlur = (field: PatientField) => {
    setErrors((current) => ({ ...current, [field]: validatePatientField(field, form[field]) }));
  };

  const changeSpecies = (speciesId: string) => {
    setForm((current) => ({ ...current, speciesId, breedId: '' }));
    setErrors((current) => ({ ...current, speciesId: undefined, breedId: undefined }));
    setBreeds([]);
    latestSpecies.current = speciesId;
    if (!speciesId) return;

    setBreedsLoading(true);
    breedApi
      .listActiveBreeds(speciesId)
      .then((found) => {
        if (latestSpecies.current === speciesId) setBreeds(found);
      })
      .catch(() => {
        if (latestSpecies.current === speciesId) setBreeds([]);
      })
      .finally(() => {
        if (latestSpecies.current === speciesId) setBreedsLoading(false);
      });
  };

  const selectClient = (selected: ClientOption | null) => {
    setClient(selected);
    update('clientId', selected?.id ?? '');
  };

  const handleCreateSpecies = async (draft: RegisterSpeciesDraft) => {
    setCreatingSub(true);
    try {
      const created = await speciesApi.registerSpecies(draft);
      const option: SpeciesOption = { id: created.id, name: created.name };
      setSpecies((current) => [...current, option].sort((a, b) => a.name.localeCompare(b.name)));
      setForm((current) => ({ ...current, speciesId: option.id, breedId: '' }));
      setErrors((current) => ({ ...current, speciesId: undefined, breedId: undefined }));
      setBreeds([]);
      latestSpecies.current = option.id;
      setSpeciesPanelOpen(false);
      showToast('Especie registrada exitosamente', 'success');
    } finally {
      setCreatingSub(false);
    }
  };

  const handleCreateBreed = async (draft: RegisterBreedDraft) => {
    setCreatingSub(true);
    try {
      const created = await breedApi.registerBreed(draft);
      const option: SpeciesOption = { id: created.id, name: created.name };
      if (created.speciesId === form.speciesId) {
        setBreeds((current) => [...current, option].sort((a, b) => a.name.localeCompare(b.name)));
        setForm((current) => ({ ...current, breedId: option.id }));
        setErrors((current) => ({ ...current, breedId: undefined }));
      }
      setBreedPanelOpen(false);
      showToast('Raza registrada exitosamente', 'success');
    } finally {
      setCreatingSub(false);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;

    const validation = validatePatientDraft(form);
    if (!validation.valid) {
      setErrors(validation.errors);
      setFormError(generalMessage(validation.errors, validation.message));
      return;
    }

    setErrors({});
    setFormError(null);
    setSaving(true);
    try {
      const created = await patientApi.registerPatient(validation.value);
      showToast('Paciente registrado exitosamente', 'success');
      navigate(canReadPets ? `/pets/${created.id}` : '/pets');
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Error al registrar el paciente';
      if (cause instanceof ApiError) {
        const fieldErrors = apiFieldErrors<PatientField>(cause.errors, FIELDS, message);
        setErrors(fieldErrors);
        setFormError(generalMessage(fieldErrors, message));
      } else {
        setFormError(message);
      }
      setSaving(false);
    }
  };

  return (
    <section className="patient-register-page vm-scope">
      <PageHeader
        breadcrumb={
          <>
            <Link to="/pets">Pacientes</Link>
            <span aria-hidden="true">/</span>
            <span>Registrar paciente</span>
          </>
        }
        title="Registrar paciente"
        description="Los campos con * son obligatorios. El código identificador se asigna automáticamente."
      />

      <form className="vm-card patient-register-form" onSubmit={handleSubmit} noValidate>
        <section className="patient-register-section">
          <div className="patient-register-section__info">
            <h2>Propietario</h2>
            <p>Solo aparecen clientes activos. Si no existe, créalo aquí mismo.</p>
          </div>
          <div className="patient-register-section__fields patient-register-section__fields--owner">
            <ClientPicker
              value={client}
              onChange={selectClient}
              search={searchClients}
              error={errors.clientId}
              disabled={saving}
            />
            {canCreateClient && (
              <div className="patient-register__owner-hint">
                <span>¿No está registrado?</span>
                <button
                  type="button"
                  className="patient-register__inline-btn"
                  disabled={saving}
                  onClick={() => setClientPanelOpen(true)}
                >
                  <PlusIcon size={13} />
                  Crear cliente nuevo
                </button>
              </div>
            )}
          </div>
        </section>

        <section className="patient-register-section">
          <div className="patient-register-section__info">
            <h2>Datos del paciente</h2>
            <p>La raza se filtra según la especie elegida.</p>
          </div>
          <div className="patient-register-section__fields">
            <div className="vm-field">
              <label className="vm-field__label" htmlFor="reg-patient-name">
                Nombre<b className="vm-field__required"> *</b>
              </label>
              <input
                id="reg-patient-name"
                value={form.name}
                maxLength={100}
                placeholder="Ej. Luna"
                disabled={saving}
                aria-invalid={Boolean(errors.name)}
                onChange={(event) => update('name', event.target.value)}
                onBlur={() => validateOnBlur('name')}
              />
              {errors.name && <small className="vm-field__error">{errors.name}</small>}
            </div>

            <div className="patient-register-section__grid-2">
              <div className="vm-field">
                <div className="patient-register__label-row">
                  <label className="vm-field__label" htmlFor="reg-patient-species">
                    Especie<b className="vm-field__required"> *</b>
                  </label>
                  {canCreateSpecies && (
                    <button
                      type="button"
                      className="patient-register__inline-btn"
                      aria-label="Agregar especie"
                      disabled={saving}
                      onClick={() => setSpeciesPanelOpen(true)}
                    >
                      <PlusIcon size={13} />
                      Agregar
                    </button>
                  )}
                </div>
                <select
                  id="reg-patient-species"
                  value={form.speciesId}
                  disabled={saving || speciesLoading}
                  aria-invalid={Boolean(errors.speciesId)}
                  onChange={(event) => changeSpecies(event.target.value)}
                  onBlur={() => validateOnBlur('speciesId')}
                >
                  <option value="">{speciesLoading ? 'Cargando especies...' : 'Selecciona una especie'}</option>
                  {species.map((option) => (
                    <option key={option.id} value={option.id}>{option.name}</option>
                  ))}
                </select>
                {errors.speciesId && <small className="vm-field__error">{errors.speciesId}</small>}
              </div>

              <div className="vm-field">
                <div className="patient-register__label-row">
                  <label className="vm-field__label" htmlFor="reg-patient-breed">
                    Raza<b className="vm-field__required"> *</b>
                  </label>
                  {canCreateBreed && form.speciesId && (
                    <button
                      type="button"
                      className="patient-register__inline-btn"
                      aria-label="Agregar raza"
                      disabled={saving}
                      onClick={() => setBreedPanelOpen(true)}
                    >
                      <PlusIcon size={13} />
                      Agregar
                    </button>
                  )}
                </div>
                <select
                  id="reg-patient-breed"
                  value={form.breedId}
                  disabled={saving || !form.speciesId || breedsLoading}
                  aria-invalid={Boolean(errors.breedId)}
                  onChange={(event) => update('breedId', event.target.value)}
                  onBlur={() => validateOnBlur('breedId')}
                >
                  <option value="">
                    {!form.speciesId ? 'Primero elige la especie' : breedsLoading ? 'Cargando razas...' : 'Selecciona una raza'}
                  </option>
                  {breeds.map((option) => (
                    <option key={option.id} value={option.id}>{option.name}</option>
                  ))}
                </select>
                {errors.breedId && <small className="vm-field__error">{errors.breedId}</small>}
              </div>
            </div>

            <div className="patient-register-section__grid-2">
              <div className="vm-field">
                <span className="vm-field__label">
                  Sexo<b className="vm-field__required"> *</b>
                </span>
                <div className="patient-radio-group" role="radiogroup" aria-label="Sexo" aria-invalid={Boolean(errors.gender)}>
                  {GENDERS.map((option) => (
                    <button
                      key={option}
                      type="button"
                      role="radio"
                      aria-checked={form.gender === option}
                      disabled={saving}
                      onClick={() => update('gender', option)}
                    >
                      {GENDER_LABELS[option]}
                    </button>
                  ))}
                </div>
                {errors.gender && <small className="vm-field__error">{errors.gender}</small>}
              </div>

              <div className="vm-field">
                <label className="vm-field__label" htmlFor="reg-patient-birth-date">
                  Fecha de nacimiento<b className="vm-field__required"> *</b>
                </label>
                <input
                  id="reg-patient-birth-date"
                  type="date"
                  value={dmyToIso(form.birthDate)}
                  min={oldestAllowedIsoDate()}
                  max={todayIsoDate()}
                  disabled={saving}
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
              <span className="vm-field__label">
                Estado reproductivo<b className="vm-field__required"> *</b>
              </span>
              <div
                className="patient-radio-group patient-radio-group--3"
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
                    disabled={saving}
                    onClick={() => update('reproductiveStatus', option)}
                  >
                    {REPRODUCTIVE_STATUS_LABELS[option]}
                  </button>
                ))}
              </div>
              {errors.reproductiveStatus && <small className="vm-field__error">{errors.reproductiveStatus}</small>}
            </div>

            <div className="vm-field">
              <label className="vm-field__label" htmlFor="reg-patient-color">
                Color o señas particulares <span className="patient-field__optional">(opcional)</span>
              </label>
              <input
                id="reg-patient-color"
                value={form.color}
                maxLength={50}
                placeholder="Ej. Café con blanco"
                disabled={saving}
                aria-invalid={Boolean(errors.color)}
                onChange={(event) => update('color', event.target.value)}
                onBlur={() => validateOnBlur('color')}
              />
              {errors.color && <small className="vm-field__error">{errors.color}</small>}
            </div>
          </div>
        </section>

        <section className="patient-register-section">
          <div className="patient-register-section__info">
            <h2>Medidas</h2>
            <p>Se actualizan en cada consulta.</p>
          </div>
          <div className="patient-register__measures-grid">
            <div className="vm-field">
              <label className="vm-field__label" htmlFor="reg-patient-weight">
                Peso<b className="vm-field__required"> *</b>
              </label>
              <div className="patient-register__unit-input">
                <input
                  id="reg-patient-weight"
                  value={form.weightKg}
                  inputMode="decimal"
                  placeholder="Ej. 12.5"
                  disabled={saving}
                  aria-invalid={Boolean(errors.weightKg)}
                  onChange={(event) => update('weightKg', sanitizeMeasureInput(event.target.value))}
                  onBlur={() => validateOnBlur('weightKg')}
                />
                <span className="patient-register__unit" aria-hidden="true">kg</span>
              </div>
              {errors.weightKg && <small className="vm-field__error">{errors.weightKg}</small>}
            </div>

            <div className="vm-field">
              <label className="vm-field__label" htmlFor="reg-patient-height">
                Talla<b className="vm-field__required"> *</b>
              </label>
              <div className="patient-register__unit-input">
                <input
                  id="reg-patient-height"
                  value={form.heightCm}
                  inputMode="decimal"
                  placeholder="Ej. 45"
                  disabled={saving}
                  aria-invalid={Boolean(errors.heightCm)}
                  onChange={(event) => update('heightCm', sanitizeMeasureInput(event.target.value))}
                  onBlur={() => validateOnBlur('heightCm')}
                />
                <span className="patient-register__unit" aria-hidden="true">cm</span>
              </div>
              {errors.heightCm && <small className="vm-field__error">{errors.heightCm}</small>}
            </div>
          </div>
        </section>

        {formError && (
          <div className="patient-register__error-wrap">
            <div className="patients-alert" role="alert">{formError}</div>
          </div>
        )}

        <footer className="patient-register-footer">
          <span className="patient-register-footer__hint">
            Al guardar se abrirá la ficha clínica del paciente.
          </span>
          <div className="patient-register-footer__actions">
            <Link className="vm-btn vm-btn--secondary" to="/pets">Cancelar</Link>
            <button className="vm-btn vm-btn--primary" type="submit" disabled={saving || speciesLoading}>
              {saving ? 'Guardando…' : 'Guardar paciente'}
            </button>
          </div>
        </footer>
      </form>

      <SidePanel
        open={speciesPanelOpen}
        onClose={() => {
          if (!creatingSub) setSpeciesPanelOpen(false);
        }}
        ariaLabel="Agregar especie"
        closeDisabled={creatingSub}
        header={
          <div className="patient-panel__identity">
            <span className="patient-panel__eyebrow">Catálogo</span>
            <h2 className="patient-panel__name">Agregar especie</h2>
          </div>
        }
      >
        <SpeciesForm
          onSubmit={handleCreateSpecies}
          onCancel={() => setSpeciesPanelOpen(false)}
          isLoading={creatingSub}
        />
      </SidePanel>

      <SidePanel
        open={breedPanelOpen}
        onClose={() => {
          if (!creatingSub) setBreedPanelOpen(false);
        }}
        ariaLabel="Agregar raza"
        closeDisabled={creatingSub}
        header={
          <div className="patient-panel__identity">
            <span className="patient-panel__eyebrow">Catálogo</span>
            <h2 className="patient-panel__name">Agregar raza</h2>
          </div>
        }
      >
        <BreedForm
          key={form.speciesId}
          species={species}
          initialValue={{ name: '', speciesId: form.speciesId }}
          onSubmit={handleCreateBreed}
          onCancel={() => setBreedPanelOpen(false)}
          isLoading={creatingSub}
        />
      </SidePanel>

      <SidePanel
        open={clientPanelOpen}
        onClose={() => setClientPanelOpen(false)}
        ariaLabel="Crear cliente nuevo"
        header={
          <div className="patient-panel__identity">
            <span className="patient-panel__eyebrow">Propietario</span>
            <h2 className="patient-panel__name">Crear cliente nuevo</h2>
          </div>
        }
      >
        <ClientRegisterForm
          layout="panel"
          onSuccess={(created) => {
            selectClient({
              id: created.id,
              identification: created.identification,
              firstName: created.firstName,
              lastName: created.lastName,
            });
            setClientPanelOpen(false);
          }}
          onCancel={() => setClientPanelOpen(false)}
        />
      </SidePanel>
    </section>
  );
}
