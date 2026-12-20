import { useEffect, useState, type FormEvent } from 'react';
import { validateSpeciesDraft } from '../../pets/schemas/species';
import type { RegisterSpeciesDraft, Species } from '../../pets/types';

type Props = {
  open: boolean;
  editing: Species | null;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (draft: RegisterSpeciesDraft) => Promise<void>;
};

export function SpeciesFormDialog(props: Props) {
  if (!props.open) return null;
  return <SpeciesFormDialogContent key={props.editing?.id ?? 'new'} {...props} />;
}

function SpeciesFormDialogContent({ editing, submitting, onClose, onSubmit }: Props) {
  const [name, setName] = useState(editing?.name ?? '');
  const [description, setDescription] = useState(editing?.description ?? '');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !submitting) {
        event.preventDefault();
        onClose();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [submitting, onClose]);

  const isEdit = editing !== null;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setApiError(null);
    const result = validateSpeciesDraft({ name, description });
    if (!result.valid) {
      setFieldError(result.error);
      return;
    }
    setFieldError(null);
    try {
      await onSubmit(result.value);
    } catch (cause) {
      setApiError(cause instanceof Error ? cause.message : 'No se pudo guardar la especie.');
    }
  };

  return (
    <div
      className="cat-dialog-backdrop"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <form
        className="cat-dialog vm-scope"
        role="dialog"
        aria-modal="true"
        aria-labelledby="species-dialog-title"
        onClick={(event) => event.stopPropagation()}
        onSubmit={(event) => void handleSubmit(event)}
      >
        <div className="cat-dialog__head">
          <div>
            <h2 id="species-dialog-title" className="cat-dialog__title">
              {isEdit ? 'Editar especie' : 'Nueva especie'}
            </h2>
            <p className="cat-dialog__sub">
              {isEdit
                ? 'Actualiza el nombre o la descripción de la especie.'
                : 'Se agrega al catálogo como activa.'}
            </p>
          </div>
          <button
            type="button"
            className="vm-panel__close"
            aria-label="Cerrar"
            disabled={submitting}
            onClick={onClose}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        {apiError && (
          <div className="vm-banner vm-banner--danger" role="alert">
            {apiError}
          </div>
        )}

        <div className="cat-dialog__grid">
          <div className="cat-span-12">
            <label className="proc-label" htmlFor="species-form-name">
              Nombre <span className="proc-req">*</span>
            </label>
            <input
              id="species-form-name"
              className={`proc-input${fieldError ? ' proc-input--bad' : ''}`}
              placeholder="Ej.: Canino, Felino, Ave"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (fieldError) setFieldError(null);
              }}
              autoFocus
            />
            {fieldError && <div className="proc-err">{fieldError}</div>}
          </div>

          <div className="cat-span-12">
            <label className="proc-label" htmlFor="species-form-desc">
              Descripción
            </label>
            <textarea
              id="species-form-desc"
              className="proc-input"
              rows={3}
              placeholder="Opcional"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </div>
        </div>

        <div className="cat-dialog__actions">
          <button
            type="button"
            className="vm-btn vm-btn--secondary"
            disabled={submitting}
            onClick={onClose}
          >
            Cancelar
          </button>
          <button type="submit" className="vm-btn vm-btn--primary" disabled={submitting}>
            {submitting ? 'Guardando…' : isEdit ? 'Guardar cambios' : 'Guardar especie'}
          </button>
        </div>
      </form>
    </div>
  );
}
