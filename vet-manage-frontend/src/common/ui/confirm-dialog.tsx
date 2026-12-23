import { useEffect, useId, type ReactNode } from 'react';

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  tone?: 'primary' | 'danger';
  icon?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  submitting?: boolean;
  submittingLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  children: ReactNode;
};

export function ConfirmDialog({
  open,
  title,
  tone = 'primary',
  icon,
  confirmLabel,
  cancelLabel = 'Cancelar',
  submitting = false,
  submittingLabel = 'Guardando…',
  onConfirm,
  onCancel,
  children,
}: ConfirmDialogProps) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !submitting) {
        event.preventDefault();
        onCancel();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, submitting, onCancel]);

  if (!open) return null;

  const confirmClass = tone === 'danger' ? 'vm-btn vm-btn--danger-solid' : 'vm-btn vm-btn--primary';

  return (
    <div
      className="vm-dialog-backdrop"
      data-testid="confirm-dialog-backdrop"
      onClick={() => {
        if (!submitting) onCancel();
      }}
    >
      <div
        className="vm-dialog vm-scope"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="vm-dialog__header">
          <div className="vm-dialog__header-main">
            {icon && <div className={`vm-dialog__icon vm-dialog__icon--${tone}`}>{icon}</div>}
            <h2 id={titleId} className="vm-dialog__title">{title}</h2>
          </div>
          <button
            type="button"
            className="vm-dialog__close"
            aria-label="Cerrar"
            disabled={submitting}
            onClick={onCancel}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <div className="vm-dialog__body">{children}</div>

        <div className="vm-dialog__actions">
          <button
            type="button"
            className="vm-btn vm-btn--secondary"
            disabled={submitting}
            onClick={onCancel}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={confirmClass}
            disabled={submitting}
            onClick={onConfirm}
          >
            {submitting ? submittingLabel : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
