import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useToast } from '../../../common/components/toast-context';
import { ApiError } from '../../../infrastructure/api/http-client';
import { schedulingApi } from '../services/scheduling-api';
import type { BranchDraft, BranchRecord } from '../types';
import './branches.css';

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

export function BranchEditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [branch, setBranch] = useState<BranchRecord | null>(null);
  const [form, setForm] = useState<BranchDraft>({ nombre: '', direccion: '' });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [problem, setProblem] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    if (!id) return;
    schedulingApi.getManagedBranch(id)
      .then((loaded) => {
        if (!active) return;
        setBranch(loaded);
        setForm({ nombre: loaded.nombre, direccion: loaded.direccion });
      })
      .catch((error: unknown) => {
        if (active) setProblem(error instanceof Error ? error.message : 'No se pudo consultar la sucursal.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  function update(field: Field, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setProblem('');
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!id || saving) return;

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
      const updated = await schedulingApi.updateBranch(id, draft);
      setBranch(updated);
      showToast('Sucursal modificada correctamente', 'success');
      navigate(`/appointments/branches/${encodeURIComponent(id)}`);
    } catch (cause) {
      const messages = cause instanceof ApiError && cause.errors.length > 0
        ? cause.errors
        : [cause instanceof Error ? cause.message : 'No se pudo modificar la sucursal.'];
      const fieldErrors = mapApiErrors(messages);
      if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors);
      else setProblem(messages[0] ?? 'No se pudo modificar la sucursal.');
    } finally {
      setSaving(false);
    }
  }

  if (!id) {
    return <section className="inventory-page branches-page"><div className="branches-error" role="alert">La sucursal no existe</div></section>;
  }
  if (loading) {
    return <section className="inventory-page branches-page"><div className="empty-state" role="status">Cargando sucursal…</div></section>;
  }
  if (problem && !branch) {
    return <section className="inventory-page branches-page"><div className="branches-error" role="alert">{problem}</div></section>;
  }
  if (!branch) return null;

  return (
    <section className="inventory-page inventory-form-page branches-page">
      <Link className="back-link" to={`/appointments/branches/${encodeURIComponent(id)}`}>← Volver a la ficha</Link>
      <div className="page-heading">
        <div>
          <span className="eyebrow">Agenda · Sucursales</span>
          <h2>Modificar sucursal</h2>
          <p>Actualiza el nombre o la dirección sin cambiar la identidad de la sucursal.</p>
        </div>
      </div>
      <form className="product-form" onSubmit={(event) => void submit(event)} noValidate>
        <div className="form-section">
          <div className="form-section__heading">
            <span className="section-number">01</span>
            <div><h3>Datos de la sucursal</h3><p>Los vínculos de citas existentes se conservan.</p></div>
          </div>
          <div className="form-grid">
            <Field label="Nombre" error={errors.nombre}>
              <input value={form.nombre} maxLength={NAME_MAX} onChange={(event) => update('nombre', event.target.value)} aria-invalid={Boolean(errors.nombre)} />
            </Field>
            <Field label="Dirección" error={errors.direccion}>
              <input value={form.direccion} maxLength={ADDRESS_MAX} onChange={(event) => update('direccion', event.target.value)} aria-invalid={Boolean(errors.direccion)} />
            </Field>
          </div>
        </div>
        {problem && <div className="branches-error" role="alert">{problem}</div>}
        <div className="form-actions">
          <Link className="button button--ghost" to={`/appointments/branches/${encodeURIComponent(id)}`}>Cancelar</Link>
          <button className="button button--primary" type="submit" disabled={saving}>
            {saving ? 'Guardando…' : 'Guardar cambios'}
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
