import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { CheckIcon } from '../../../common/components/icons';

type Props = {
  open: boolean;
  patientName: string;
  saving: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function FinishAttentionDialog({ open, patientName, saving, onCancel, onConfirm }: Props) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) {
        event.preventDefault();
        onCancel();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, saving, onCancel]);

  if (!open) return null;

  return createPortal(
    <div
      className="vm-dialog-backdrop"
      role="presentation"
      onClick={() => {
        if (!saving) onCancel();
      }}
    >
      <div
        className="vm-dialog ca-finish-dialog vm-scope"
        role="dialog"
        aria-modal="true"
        aria-labelledby="ca-finish-dialog-title"
        onClick={(event) => event.stopPropagation()}
      >
        <span className="ca-finish-dialog__icon" aria-hidden="true">
          <CheckIcon size={24} />
        </span>
        <h3 id="ca-finish-dialog-title">¿Guardar la atención de {patientName}?</h3>
        <p>
          La cita pasará a Finalizada. La consulta y la receta quedarán en solo lectura y solo se podrán corregir.
        </p>
        <div className="ca-finish-dialog__actions">
          <button
            type="button"
            className="vm-btn vm-btn--secondary"
            disabled={saving}
            onClick={onCancel}
          >
            Seguir editando
          </button>
          <button
            type="button"
            className="vm-btn vm-btn--primary"
            disabled={saving}
            onClick={onConfirm}
          >
            {saving ? 'Guardando…' : 'Guardar atención'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
