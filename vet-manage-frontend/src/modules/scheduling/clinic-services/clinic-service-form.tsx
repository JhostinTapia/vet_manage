import { useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  DESCRIPCION_MAX,
  DURACION_OPCIONES,
  EMPTY_CLINIC_SERVICE_FORM,
  NOMBRE_MAX,
  mapApiErrorsToFields,
  validateClinicServiceForm,
  type ClinicServiceFieldErrors,
  type ClinicServiceForm as FormValues,
} from './clinic-service-form-schema';
import type { ClinicServiceDraft } from './types';

type Props = {
  // Debe lanzar el error de la API para mostrarlo en el formulario.
  onSubmit: (draft: ClinicServiceDraft) => Promise<void>;
  cancelTo: string;
  // Datos con los que empieza el formulario (al modificar un servicio).
  initialValues?: FormValues;
  submitLabel?: string;
  sectionDescription?: string;
};

export function ClinicServiceForm({
  onSubmit,
  cancelTo,
  initialValues = EMPTY_CLINIC_SERVICE_FORM,
  submitLabel = 'Registrar servicio',
  sectionDescription = 'Queda activo y sin tarifa en las sucursales hasta que se le registre una.',
}: Props) {
  const [form, setForm] = useState<FormValues>(initialValues);
  const [errors, setErrors] = useState<ClinicServiceFieldErrors>({});
  const [problem, setProblem] = useState('');
  const [saving, setSaving] = useState(false);

  function update(field: keyof FormValues, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setProblem('');
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    const validation = validateClinicServiceForm(form);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setProblem('');
    setSaving(true);
    try {
      await onSubmit(validation.value);
    } catch (cause) {
      const apiError = cause as { message?: string; errors?: string[] };
      const messages = apiError.errors?.length ? apiError.errors : [apiError.message ?? ''];
      const fieldErrors = mapApiErrorsToFields(messages);
      if (Object.keys(fieldErrors).length > 0) setErrors(fieldErrors);
      // Falta de permisos u otros errores se muestran sobre los botones.
      else setProblem(apiError.message ?? 'No se pudo guardar el servicio.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="product-form" onSubmit={(event) => void submit(event)} noValidate>
      <div className="form-section">
        <div className="form-section__heading">
          <span className="section-number">01</span>
          <div>
            <h3>Datos del servicio</h3>
            <p>{sectionDescription}</p>
          </div>
        </div>
        <div className="form-grid">
          <Field className="form-grid__full" label="Nombre" error={errors.nombre}>
            <input
              value={form.nombre}
              maxLength={NOMBRE_MAX}
              onChange={(event) => update('nombre', event.target.value)}
              placeholder="Ej. Control postoperatorio"
              aria-invalid={Boolean(errors.nombre)}
            />
          </Field>
          <Field className="form-grid__full" label="Descripción" error={errors.descripcion}>
            <textarea
              rows={4}
              value={form.descripcion}
              onChange={(event) => update('descripcion', event.target.value)}
              placeholder="En qué consiste el servicio, para la recepción y los clientes"
              aria-invalid={Boolean(errors.descripcion)}
            />
            <small className={form.descripcion.trim().length > DESCRIPCION_MAX ? 'field-error' : undefined}>
              {form.descripcion.trim().length}/{DESCRIPCION_MAX} caracteres
            </small>
          </Field>
          <Field label="Duración máxima de una cita" error={errors.duracionMaximaMin}>
            <select
              value={form.duracionMaximaMin}
              onChange={(event) => update('duracionMaximaMin', event.target.value)}
              aria-invalid={Boolean(errors.duracionMaximaMin)}
            >
              {DURACION_OPCIONES.map((minutes) => (
                <option key={minutes} value={String(minutes)}>{`${minutes} minutos`}</option>
              ))}
            </select>
          </Field>
        </div>
      </div>

      {problem && <div className="form-problem" role="alert">{problem}</div>}

      <div className="form-actions">
        <Link className="button button--ghost" to={cancelTo}>Cancelar</Link>
        <button className="button button--primary" type="submit" disabled={saving}>
          {saving ? 'Guardando…' : submitLabel}
        </button>
      </div>
    </form>
  );
}

function Field({ label, error, className = '', children }: { label: string; error?: string; className?: string; children: ReactNode }) {
  return (
    <label className={`field ${className}`}>
      <span>{label}<b> *</b></span>
      {children}
      {error && <small className="field-error" role="alert">{error}</small>}
    </label>
  );
}
