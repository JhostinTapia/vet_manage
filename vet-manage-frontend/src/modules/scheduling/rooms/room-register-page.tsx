import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useToast } from '../../../common/components/toast-context';
import { ApiError } from '../../../infrastructure/api/http-client';
import type { Branch, RoomDraft } from '../types';
import { ROOMS_PATH } from './paths';
import { roomsApi } from './rooms-api';
import './rooms.css';

const NAME_MAX = 100;
const MESSAGES = {
  nameRequired: 'Ingrese el nombre del consultorio',
  nameTooLong: `El nombre no puede superar ${NAME_MAX} caracteres`,
  branchRequired: 'Seleccione la sucursal',
  branchInvalid: 'La sucursal seleccionada no es válida',
  branchNotFound: 'La sucursal no existe',
  branchInactive: 'La sucursal está inactiva; solo se puede registrar un consultorio en una sucursal activa',
  duplicated: 'Ya existe un consultorio con ese nombre en esa sucursal',
} as const;

type Field = keyof RoomDraft;
type FieldErrors = Partial<Record<Field, string>>;

function mapApiErrors(messages: string[]): FieldErrors {
  const fields: Record<string, Field> = {
    [MESSAGES.nameRequired]: 'nombre',
    [MESSAGES.nameTooLong]: 'nombre',
    [MESSAGES.duplicated]: 'nombre',
    [MESSAGES.branchRequired]: 'sucursalId',
    [MESSAGES.branchInvalid]: 'sucursalId',
    [MESSAGES.branchNotFound]: 'sucursalId',
    [MESSAGES.branchInactive]: 'sucursalId',
  };
  return messages.reduce<FieldErrors>((errors, message) => {
    const field = fields[message];
    if (field && !errors[field]) errors[field] = message;
    return errors;
  }, {});
}

// Registrar un consultorio en una sucursal activa.
export function RoomRegisterPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loadingBranches, setLoadingBranches] = useState(true);
  const [form, setForm] = useState<RoomDraft>({ sucursalId: '', nombre: '' });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [problem, setProblem] = useState('');
  const [saving, setSaving] = useState(false);

  // Solo se ofrecen sucursales activas; la API ya las devuelve así.
  useEffect(() => {
    let active = true;
    roomsApi.listActiveBranches()
      .then((items) => {
        if (!active) return;
        setBranches(items);
        if (items.length === 0) setProblem('No hay sucursales activas. Registra o reactiva una sucursal antes de agregar consultorios.');
      })
      .catch((error: unknown) => {
        if (active) setProblem(error instanceof Error ? error.message : 'No se pudieron consultar las sucursales.');
      })
      .finally(() => {
        if (active) setLoadingBranches(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function update(field: Field, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setProblem('');
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;

    const draft = {
      sucursalId: form.sucursalId.trim(),
      nombre: form.nombre.trim().replace(/\s+/g, ' '),
    };
    const validationErrors: FieldErrors = {};
    if (!draft.sucursalId) validationErrors.sucursalId = MESSAGES.branchRequired;
    if (!draft.nombre) validationErrors.nombre = MESSAGES.nameRequired;
    else if (draft.nombre.length > NAME_MAX) validationErrors.nombre = MESSAGES.nameTooLong;
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setProblem('');
    setSaving(true);
    try {
      await roomsApi.register(draft);
      showToast('Consultorio registrado correctamente', 'success');
      navigate(ROOMS_PATH);
    } catch (cause) {
      const messages = cause instanceof ApiError && cause.errors.length > 0
        ? cause.errors
        : [cause instanceof Error ? cause.message : 'No se pudo registrar el consultorio.'];
      const fieldErrors = mapApiErrors(messages);
      if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors);
      else setProblem(messages[0] ?? 'No se pudo registrar el consultorio.');
    } finally {
      setSaving(false);
    }
  }

  const noBranches = !loadingBranches && branches.length === 0;

  return (
    <section className="inventory-page inventory-form-page rooms-page">
      <Link className="back-link" to={ROOMS_PATH}>← Volver a consultorios</Link>
      <div className="page-heading">
        <div>
          <span className="eyebrow">Agenda · Consultorios</span>
          <h2>Registrar consultorio</h2>
          <p>El consultorio se registrará Activo y podrá seleccionarse al agendar citas en su sucursal.</p>
        </div>
      </div>

      <form className="product-form" onSubmit={(event) => void submit(event)} noValidate>
        <div className="form-section">
          <div className="form-section__heading">
            <span className="section-number">01</span>
            <div>
              <h3>Datos del consultorio</h3>
              <p>Elige la sucursal activa e ingresa un nombre disponible en esa sede.</p>
            </div>
          </div>
          <div className="form-grid">
            <Field label="Sucursal" error={errors.sucursalId}>
              <select
                value={form.sucursalId}
                onChange={(event) => update('sucursalId', event.target.value)}
                disabled={loadingBranches || noBranches}
                aria-invalid={Boolean(errors.sucursalId)}
              >
                <option value="">
                  {loadingBranches ? 'Cargando sucursales…' : noBranches ? 'No hay sucursales activas' : 'Selecciona una sucursal'}
                </option>
                {branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>{branch.nombre}</option>
                ))}
              </select>
            </Field>
            <Field label="Nombre" error={errors.nombre}>
              <input
                value={form.nombre}
                maxLength={NAME_MAX}
                onChange={(event) => update('nombre', event.target.value)}
                placeholder="Ej. Consultorio 3"
                aria-invalid={Boolean(errors.nombre)}
              />
            </Field>
          </div>
        </div>

        {problem && <div className="form-problem" role="alert">{problem}</div>}
        <div className="form-actions">
          <Link className="button button--ghost" to={ROOMS_PATH}>Cancelar</Link>
          <button className="button button--primary" type="submit" disabled={saving || noBranches}>
            {saving ? 'Guardando…' : 'Registrar consultorio'}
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
