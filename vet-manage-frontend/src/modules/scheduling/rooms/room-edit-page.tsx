import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useToast } from '../../../common/components/toast-context';
import { ApiError } from '../../../infrastructure/api/http-client';
import type { RoomBranch, RoomRecord } from '../types';
import { ROOMS_PATH } from './paths';
import { roomsApi } from './rooms-api';
import './rooms.css';

const NAME_MAX = 100;
const MESSAGES = {
  nameRequired: 'Ingrese el nombre del consultorio',
  nameTooLong: `El nombre no puede superar ${NAME_MAX} caracteres`,
  duplicated: 'El nombre ya existe en la sucursal',
  inactive: 'No se puede modificar un consultorio dado de baja',
} as const;

// Modificar el nombre de un consultorio sin afectar las citas ya asignadas.
export function RoomEditPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [room, setRoom] = useState<RoomRecord | null>(null);
  const [branchName, setBranchName] = useState('');
  const [nombre, setNombre] = useState('');
  const [loading, setLoading] = useState(true);
  const [nameError, setNameError] = useState('');
  const [problem, setProblem] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([roomsApi.getById(id), roomsApi.listBranches()])
      .then(([found, branches]: [RoomRecord, RoomBranch[]]) => {
        if (!active) return;
        setRoom(found);
        setNombre(found.nombre);
        setBranchName(branches.find((branch) => branch.id === found.sucursalId)?.nombre ?? '');
      })
      .catch((error: unknown) => {
        if (active) setProblem(error instanceof Error ? error.message : 'No se pudo cargar el consultorio.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  function updateName(value: string) {
    setNombre(value);
    setNameError('');
    setProblem('');
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;

    const clean = nombre.trim().replace(/\s+/g, ' ');
    if (!clean) {
      setNameError(MESSAGES.nameRequired);
      return;
    }
    if (clean.length > NAME_MAX) {
      setNameError(MESSAGES.nameTooLong);
      return;
    }

    setNameError('');
    setProblem('');
    setSaving(true);
    try {
      await roomsApi.update(id, { nombre: clean });
      showToast('Consultorio actualizado correctamente', 'success');
      navigate(ROOMS_PATH);
    } catch (cause) {
      const messages = cause instanceof ApiError && cause.errors.length > 0
        ? cause.errors
        : [cause instanceof Error ? cause.message : 'No se pudo actualizar el consultorio.'];
      const fieldError = messages.find(
        (message) => message === MESSAGES.nameRequired
          || message === MESSAGES.nameTooLong
          || message === MESSAGES.duplicated,
      );
      if (fieldError) setNameError(fieldError);
      else setProblem(messages[0] ?? 'No se pudo actualizar el consultorio.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="inventory-page inventory-form-page rooms-page">
      <Link className="back-link" to={ROOMS_PATH}>← Volver a consultorios</Link>
      <div className="page-heading">
        <div>
          <span className="eyebrow">Agenda · Consultorios</span>
          <h2>Modificar consultorio</h2>
          <p>Actualiza el nombre del consultorio; las citas asignadas conservan su vínculo.</p>
        </div>
      </div>

      {loading ? (
        <div className="empty-state" role="status">Cargando consultorio…</div>
      ) : !room || !room.estado ? (
        <div className="rooms-error" role="alert">{room && !room.estado ? MESSAGES.inactive : problem || 'No se pudo cargar el consultorio.'}</div>
      ) : (
        <form className="product-form" onSubmit={(event) => void submit(event)} noValidate>
          <div className="form-section">
            <div className="form-section__heading">
              <span className="section-number">01</span>
              <div>
                <h3>Datos del consultorio</h3>
                <p>El nombre debe ser único dentro de la sucursal.</p>
              </div>
            </div>
            <div className="form-grid">
              <Field label="Sucursal">
                <input value={branchName || room.sucursalId} readOnly disabled />
              </Field>
              <Field label="Nombre" error={nameError}>
                <input
                  value={nombre}
                  maxLength={NAME_MAX}
                  onChange={(event) => updateName(event.target.value)}
                  placeholder="Ej. Consultorio General"
                  aria-invalid={Boolean(nameError)}
                />
              </Field>
            </div>
          </div>

          {problem && <div className="form-problem" role="alert">{problem}</div>}
          <div className="form-actions">
            <Link className="button button--ghost" to={ROOMS_PATH}>Cancelar</Link>
            <button className="button button--primary" type="submit" disabled={saving}>
              {saving ? 'Guardando…' : 'Guardar cambios'}
            </button>
          </div>
        </form>
      )}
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
