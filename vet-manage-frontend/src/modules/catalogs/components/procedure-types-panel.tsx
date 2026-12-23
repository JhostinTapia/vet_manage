import { useState } from 'react';
import { SidePanel, StatusTag } from '../../../common/ui';
import { getCatalogInitials, getCatalogTone, pluralize } from '../catalog-tone';
import type { ProcedureType } from '../procedure-types.service';

type Props = {
  open: boolean;
  onClose: () => void;
  types: ProcedureType[];
  procedureCountByType: Record<string, number>;
  canCreate: boolean;
  canToggleStatus: boolean;
  onCreateType: (draft: { name: string; description?: string }) => Promise<ProcedureType>;
  onRequestToggle: (type: ProcedureType) => void;
};

export function ProcedureTypesPanel({
  open,
  onClose,
  types,
  procedureCountByType,
  canCreate,
  canToggleStatus,
  onCreateType,
  onRequestToggle,
}: Props) {
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const resetForm = () => {
    setCreating(false);
    setName('');
    setDescription('');
    setError(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError('El nombre es obligatorio');
      return;
    }
    if (types.some((t) => t.name.toLowerCase() === trimmed.toLowerCase())) {
      setError('Ya existe un tipo de procedimiento con ese nombre');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await onCreateType({ name: trimmed, description: description.trim() || undefined });
      resetForm();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo registrar el tipo');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SidePanel
      open={open}
      onClose={handleClose}
      ariaLabel="Tipos de procedimiento"
      header={(
        <div className="cat-panel-head">
          <span
            className="cat-panel-head__icon"
            style={{ width: 44, height: 44, background: '#EFEAFF', color: '#6B4FC8' }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M12 3 3 7.5l9 4.5 9-4.5z" />
              <path d="m3 12 9 4.5 9-4.5M3 16.5 12 21l9-4.5" />
            </svg>
          </span>
          <div className="cat-panel-head__copy" style={{ gap: 2 }}>
            <h2 className="cat-panel-head__title">Tipos de procedimiento</h2>
            <span className="cat-sub">Agrupan el catálogo y aparecen en el formulario.</span>
          </div>
        </div>
      )}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {canCreate && creating && (
          <div className="cat-inline-create">
            <div>
              <label className="proc-label" htmlFor="panel-type-name">
                Nombre del tipo <span className="proc-req">*</span>
              </label>
              <input
                id="panel-type-name"
                className={`proc-input${error ? ' proc-input--bad' : ''}`}
                placeholder="Ej.: Odontología"
                value={name}
                onChange={(event) => {
                  setName(event.target.value);
                  if (error) setError(null);
                }}
              />
              {error && <div className="proc-err">{error}</div>}
            </div>
            <input
              className="proc-input"
              aria-label="Descripción del tipo"
              placeholder="Descripción (opcional)"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
            <div className="cat-inline-create__actions">
              <button
                type="button"
                className="vm-btn vm-btn--secondary vm-btn--sm"
                disabled={saving}
                onClick={resetForm}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="vm-btn vm-btn--primary vm-btn--sm"
                disabled={saving}
                onClick={() => void handleSave()}
              >
                {saving ? 'Guardando…' : 'Guardar tipo'}
              </button>
            </div>
          </div>
        )}

        {canCreate && !creating && (
          <button
            type="button"
            className="cat-add-dashed"
            onClick={() => {
              setCreating(true);
              setError(null);
            }}
          >
            + Nuevo tipo
          </button>
        )}

        {types.map((type) => {
          const [bg, fg] = getCatalogTone(type.name, type.isActive);
          const count = procedureCountByType[type.id] ?? 0;
          return (
            <div key={type.id} className="cat-item" style={{ padding: '10px 10px 10px 12px' }}>
              <span className="cat-cell" style={{ gap: 10 }}>
                <span className="cat-sq" style={{ width: 30, height: 30, background: bg, color: fg }}>
                  {getCatalogInitials(type.name)}
                </span>
                <span className="cat-txt">
                  <span className={`cat-nm${type.isActive ? '' : ' cat-nm--muted'}`}>{type.name}</span>
                  <span className="cat-sub">{pluralize(count, 'procedimiento', 'procedimientos')}</span>
                </span>
              </span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <StatusTag tone={type.isActive ? 'success' : 'warning'}>
                  {type.isActive ? 'Activo' : 'Inactivo'}
                </StatusTag>
                {canToggleStatus && (
                  <button
                    type="button"
                    className="vm-btn vm-btn--secondary vm-btn--sm"
                    onClick={() => onRequestToggle(type)}
                  >
                    {type.isActive ? 'Inactivar' : 'Activar'}
                  </button>
                )}
              </span>
            </div>
          );
        })}

        {types.length === 0 && (
          <div className="cat-item cat-item--empty">
            No hay tipos de procedimiento registrados
          </div>
        )}
      </div>
    </SidePanel>
  );
}
