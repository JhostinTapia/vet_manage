import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useToast } from '../../../common/components/toast-context';
import { ApiError } from '../../../infrastructure/api/http-client';
import { schedulingApi } from '../services/scheduling-api';
import type { BranchDraft } from '../types';
import './branches.css';

const BRANCHES_PATH = '/appointments/branches';
const NAME_MAX = 100;
const ADDRESS_MAX = 255;
const MESSAGES = {
  nameRequired: 'El nombre es obligatorio',
  addressRequired: 'La dirección es obligatoria',
  nameTooLong: `El nombre no puede superar ${NAME_MAX} caracteres`,
  addressTooLong: `La dirección no puede superar ${ADDRESS_MAX} caracteres`,
  duplicated: 'Ya existe una sucursal con ese nombre',
} as const;

type Field = keyof BranchDraft;
type FieldErrors = Partial<Record<Field, string>>;
type FormValues = BranchDraft;

function mapApiErrors(messages: string[]): FieldErrors {
  const fields: Record<string, Field> = {
    [MESSAGES.nameRequired]: 'nombre',
    [MESSAGES.nameTooLong]: 'nombre',
    [MESSAGES.duplicated]: 'nombre',
    [MESSAGES.addressRequired]: 'direccion',
    [MESSAGES.addressTooLong]: 'direccion',
  };
  return messages.reduce<FieldErrors>((errors, message) => {
    const field = fields[message];
    if (field && !errors[field]) errors[field] = message;
    return errors;
  }, {});
}

export function BranchRegisterPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [form, setForm] = useState<FormValues>({ nombre: '', direccion: '' });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [problem, setProblem] = useState('');
  const [saving, setSaving] = useState(false);

  function update(field: Field, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setProblem('');
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;

    const draft = {
      nombre: form.nombre.trim().replace(/\s+/g, ' '),
      direccion: form.direccion.trim().replace(/\s+/g, ' '),
    };
    const validationErrors: FieldErrors = {};
    if (!draft.nombre) validationErrors.nombre = MESSAGES.nameRequired;
    else if (draft.nombre.length > NAME_MAX) validationErrors.nombre = MESSAGES.nameTooLong;
    if (!draft.direccion) validationErrors.direccion = MESSAGES.addressRequired;
    else if (draft.direccion.length > ADDRESS_MAX) validationErrors.direccion = MESSAGES.addressTooLong;
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setProblem('');
    setSaving(true);
    try {
      await schedulingApi.registerBranch(draft);
      showToast('Sucursal registrada correctamente', 'success');
      navigate(BRANCHES_PATH);
    } catch (cause) {
      const messages = cause instanceof ApiError && cause.errors.length > 0
        ? cause.errors
        : [cause instanceof Error ? cause.message : 'No se pudo registrar la sucursal.'];
      const fieldErrors = mapApiErrors(messages);
      if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors);
      else setProblem(messages[0] ?? 'No se pudo registrar la sucursal.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="inventory-page inventory-form-page branches-page">
      <Link className="back-link" to={BRANCHES_PATH}>← Volver a sucursales</Link>
      <div className="page-heading">
        <div>
          <span className="eyebrow">Agenda · Sucursales</span>
          <h2>Registrar sucursal</h2>
          <p>La sucursal se registrará Activa y estará disponible para agendar.</p>
        </div>
      </div>

      <form className="product-form" onSubmit={(event) => void submit(event)} noValidate>
        <div className="form-section">
          <div className="form-section__heading">
            <span className="section-number">01</span>
            <div>
              <h3>Datos de la sucursal</h3>
              <p>Ingresa el nombre y la dirección de la nueva sucursal.</p>
            </div>
          </div>
          <div className="form-grid">
            <Field label="Nombre" error={errors.nombre}>
              <input
                value={form.nombre}
                maxLength={NAME_MAX}
                onChange={(event) => update('nombre', event.target.value)}
                aria-invalid={Boolean(errors.nombre)}
              />
            </Field>
            <Field label="Dirección" error={errors.direccion}>
              <input
                value={form.direccion}
                maxLength={ADDRESS_MAX}
                onChange={(event) => update('direccion', event.target.value)}
                aria-invalid={Boolean(errors.direccion)}
              />
            </Field>
          </div>
        </div>

        {problem && <div className="branches-error" role="alert">{problem}</div>}
        <div className="form-actions">
          <Link className="button button--ghost" to={BRANCHES_PATH}>Cancelar</Link>
          <button className="button button--primary" type="submit" disabled={saving}>
            {saving ? 'Guardando…' : 'Registrar sucursal'}
          </button>
        </div>
      </form>
    </section>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}<b> *</b></span>
      {children}
      {error && <small className="field-error" role="alert">{error}</small>}
    </label>
  );
}
