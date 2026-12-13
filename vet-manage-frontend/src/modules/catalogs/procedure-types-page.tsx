import { useEffect, useState } from 'react';
import { PlusIcon } from '../../common/components/icons';
import { useToast } from '../../common/components/toast-context';
import { useAuth } from '../auth/auth-context';
import { procedureTypesApi } from './procedure-types.service';
import type { ProcedureType, RegisterProcedureTypeDraft } from './procedure-types.service';
import './procedure-types-page.css';

function ProcedureTypeForm({
  onSubmit,
  onCancel,
  isLoading,
}: {
  onSubmit: (draft: RegisterProcedureTypeDraft) => Promise<void>;
  onCancel: () => void;
  isLoading: boolean;
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const normalizedName = name.trim();
    if (!normalizedName) {
      setError('El nombre es obligatorio');
      return;
    }

    setError(null);
    try {
      await onSubmit({ name: normalizedName, description: description.trim() || undefined });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Error al registrar el tipo de procedimiento');
    }
  };

  return (
    <form onSubmit={submit}>
      <label className="field" htmlFor="procedure-type-name">
        <span>Nombre <b>*</b></span>
        <input
          id="procedure-type-name"
          value={name}
          maxLength={100}
          onChange={(event) => {
            setName(event.target.value);
            if (error) setError(null);
          }}
          disabled={isLoading}
          placeholder="Ej. Cirugía, Imagenología"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'procedure-type-error' : undefined}
        />
        {error && <small className="field-error" id="procedure-type-error" role="alert">{error}</small>}
      </label>
      <label className="field procedure-types-page__description" htmlFor="procedure-type-description">
        <span>Descripción <small>Opcional</small></span>
        <textarea
          id="procedure-type-description"
          rows={4}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          disabled={isLoading}
          placeholder="Describe qué procedimientos agrupa esta categoría..."
        />
      </label>
      <div className="form-actions">
        <button type="button" className="button button--ghost" onClick={onCancel} disabled={isLoading}>Cancelar</button>
        <button type="submit" className="button button--primary" disabled={isLoading}>
          {isLoading ? 'Guardando...' : 'Guardar tipo'}
        </button>
      </div>
    </form>
  );
}

export function ProcedureTypesPage() {
  const [items, setItems] = useState<ProcedureType[]>([]);
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [changingId, setChangingId] = useState<string | null>(null);
  const { showToast, confirm } = useToast();
  const { hasPermission } = useAuth();
  const canCreate = hasPermission('procedure-types:create');
  const canInactivate = hasPermission('procedure-types:inactivate');

  useEffect(() => {
    let cancelled = false;
    procedureTypesApi.list()
      .then((result) => {
        if (!cancelled) {
          setItems(result);
          setListError(null);
        }
      })
      .catch((cause: unknown) => {
        if (!cancelled) setListError(cause instanceof Error ? cause.message : 'No se pudo cargar el catálogo.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  const handleRegister = async (draft: RegisterProcedureTypeDraft) => {
    setSubmitting(true);
    try {
      const created = await procedureTypesApi.register(draft);
      setItems((current) => [...current, created].sort((a, b) => a.name.localeCompare(b.name, 'es')));
      setFormOpen(false);
      showToast('Tipo de procedimiento registrado exitosamente', 'success');
    } catch (cause) {
      showToast(cause instanceof Error ? cause.message : 'Error al registrar el tipo de procedimiento', 'error');
      throw cause;
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (item: ProcedureType) => {
    const activating = !item.isActive;
    const action = activating ? 'activar' : 'inactivar';
    const accepted = await confirm(
      `¿Confirmas que deseas ${action} el tipo de procedimiento "${item.name}"?`,
      `Sí, ${action}`,
      activating ? 'success' : 'danger',
    );
    if (!accepted) return;

    setChangingId(item.id);
    try {
      const updated = activating
        ? await procedureTypesApi.activate(item.id)
        : await procedureTypesApi.inactivate(item.id);
      setItems((current) => current.map((row) => (row.id === updated.id ? updated : row)));
      showToast(
        activating
          ? 'Tipo de procedimiento activado correctamente'
          : 'Tipo de procedimiento inactivado correctamente',
        'success',
      );
    } catch (cause) {
      showToast(cause instanceof Error ? cause.message : 'Error al actualizar el estado del tipo de procedimiento', 'error');
    } finally {
      setChangingId(null);
    }
  };

  return (
    <div className="procedure-types-page">
      <div className="species-toolbar">
        <div className="procedure-types-page__toolbar-copy">
          <strong>Tipos de procedimiento clínico</strong>
          <p>Clasifica los procedimientos disponibles para la atención de pacientes.</p>
        </div>
        {canCreate && (
          <button type="button" className="button button--primary" onClick={() => setFormOpen(true)}>
            <PlusIcon size={16} /> Nuevo tipo
          </button>
        )}
      </div>

      {loading ? (
        <div className="empty-state">Cargando tipos de procedimiento...</div>
      ) : listError ? (
        <div className="inline-notice inline-notice--error" role="alert">{listError}</div>
      ) : items.length === 0 ? (
        <div className="catalog-empty" role="status">
          <strong>No hay tipos de procedimiento registrados</strong>
          <p>Registra una categoría para organizar el catálogo de procedimientos clínicos.</p>
        </div>
      ) : (
        <div className="catalog-card">
          <div className="catalog-card__heading">
            <div>
              <h3>Tipos registrados</h3>
              <p>Las nuevas categorías se crean activas por defecto.</p>
            </div>
            <span className="species-count-badge">{items.length} {items.length === 1 ? 'tipo' : 'tipos'}</span>
          </div>
          <div className="product-table-wrap">
            <table className="product-table" aria-label="Tipos de procedimiento clínico">
              <thead>
                <tr><th>Nombre</th><th>Descripción</th><th>Estado</th>{canInactivate && <th>Acciones</th>}</tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.name}</strong></td>
                    <td>{item.description || 'Sin descripción'}</td>
                    <td>
                      <span className={`status-badge status-badge--${item.isActive ? 'active' : 'inactive'}`}>
                        {item.isActive ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    {canInactivate && (
                      <td>
                        <button
                          type="button"
                          className="button button--ghost"
                          aria-label={`${item.isActive ? 'Inactivar' : 'Activar'} ${item.name}`}
                          title={`${item.isActive ? 'Inactivar' : 'Activar'} tipo de procedimiento`}
                          data-tooltip={`${item.isActive ? 'Inactivar' : 'Activar'} tipo de procedimiento`}
                          disabled={changingId === item.id}
                          onClick={() => void handleToggleStatus(item)}
                        >
                          {item.isActive ? 'Inactivar' : 'Activar'}
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {formOpen && (
        <div className="modal-overlay" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !submitting) setFormOpen(false);
        }}>
          <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="procedure-type-title">
            <div className="modal-card__heading">
              <div>
                <span className="eyebrow">Catálogo</span>
                <h3 id="procedure-type-title">Registrar tipo de procedimiento</h3>
                <p>Completa la categoría clínica que deseas agregar.</p>
              </div>
              <button
                type="button"
                className="modal-card__close"
                aria-label="Cerrar formulario"
                onClick={() => setFormOpen(false)}
                disabled={submitting}
              >
                ×
              </button>
            </div>
            <div className="modal-card__body">
              <ProcedureTypeForm onSubmit={handleRegister} onCancel={() => setFormOpen(false)} isLoading={submitting} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
