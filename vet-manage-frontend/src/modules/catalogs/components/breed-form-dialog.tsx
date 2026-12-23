import { useEffect, useState, type FormEvent } from 'react';
import { validateBreedDraft, type BreedFieldErrors } from '../../pets/schemas/breed';
import type { Breed, RegisterBreedDraft, SpeciesOption } from '../../pets/types';

type Props = {
  open: boolean;
  editing: Breed | null;
  defaultSpeciesId?: string;
  activeSpecies: SpeciesOption[];
  submitting: boolean;
  onClose: () => void;
  onSubmit: (draft: RegisterBreedDraft) => Promise<void>;
};

export function BreedFormDialog(props: Props) {
  if (!props.open) return null;
  const formKey = props.editing?.id ?? `new-${props.defaultSpeciesId ?? 'default'}`;
  return <BreedFormDialogContent key={formKey} {...props} />;
}

function BreedFormDialogContent({
  editing,
  defaultSpeciesId,
  activeSpecies,
  submitting,
  onClose,
  onSubmit,
}: Props) {
  const [name, setName] = useState(editing?.name ?? '');
  const [speciesId, setSpeciesId] = useState(
    editing?.speciesId ?? defaultSpeciesId ?? activeSpecies[0]?.id ?? '',
  );
  const [description, setDescription] = useState(editing?.description ?? '');
  const [errors, setErrors] = useState<BreedFieldErrors>({});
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

  const speciesOptions =
    editing && editing.species && !activeSpecies.some((sp) => sp.id === editing.speciesId)
      ? [editing.species, ...activeSpecies]
      : activeSpecies;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setApiError(null);
    const result = validateBreedDraft({ name, speciesId, description });
    if (!result.valid) {
      setErrors(result.errors);
      return;
    }
    setErrors({});
    try {
      await onSubmit(result.value);
    } catch (cause) {
      setApiError(cause instanceof Error ? cause.message : 'No se pudo guardar la raza.');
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
        aria-labelledby="breed-dialog-title"
        onClick={(event) => event.stopPropagation()}
        onSubmit={(event) => void handleSubmit(event)}
      >
        <div className="cat-dialog__head">
          <div>
            <h2 id="breed-dialog-title" className="cat-dialog__title">
              {isEdit ? 'Editar raza' : 'Nueva raza'}
            </h2>
            <p className="cat-dialog__sub">
              {isEdit
                ? 'Actualiza los datos de la raza seleccionada.'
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
          <div className="cat-span-7">
            <label className="proc-label" htmlFor="breed-form-name">
              Nombre <span className="proc-req">*</span>
            </label>
            <input
              id="breed-form-name"
              className={`proc-input${errors.name ? ' proc-input--bad' : ''}`}
              placeholder="Ej.: Labrador retriever"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
              }}
              autoFocus
            />
            {errors.name && <div className="proc-err">{errors.name}</div>}
          </div>

          <div className="cat-span-5">
            <label className="proc-label" htmlFor="breed-form-species">
              Especie <span className="proc-req">*</span>
            </label>
            <select
              id="breed-form-species"
              className={`proc-input${errors.speciesId ? ' proc-input--bad' : ''}`}
              value={speciesId}
              onChange={(event) => {
                setSpeciesId(event.target.value);
                if (errors.speciesId) setErrors((prev) => ({ ...prev, speciesId: undefined }));
              }}
            >
              <option value="">Selecciona una especie</option>
              {speciesOptions.map((sp) => (
                <option key={sp.id} value={sp.id}>
                  {sp.name}
                </option>
              ))}
            </select>
            {errors.speciesId && <div className="proc-err">{errors.speciesId}</div>}
          </div>

          <div className="cat-span-12">
            <label className="proc-label" htmlFor="breed-form-desc">
              Descripción
            </label>
            <textarea
              id="breed-form-desc"
              className={`proc-input${errors.description ? ' proc-input--bad' : ''}`}
              rows={3}
              placeholder="Opcional"
              value={description}
              onChange={(event) => {
                setDescription(event.target.value);
                if (errors.description) setErrors((prev) => ({ ...prev, description: undefined }));
              }}
            />
            {errors.description && <div className="proc-err">{errors.description}</div>}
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
            {submitting ? 'Guardando…' : isEdit ? 'Guardar cambios' : 'Guardar raza'}
          </button>
        </div>
      </form>
    </div>
  );
}
