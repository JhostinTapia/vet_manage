import { useId, useState } from 'react';
import { ConfirmDialog } from '../../../common/ui';
import type { ClientListItem } from '../types';
import { ClientStatusTag } from './client-status-tag';

export const DEACTIVATION_REASON_MAX = 500;
export const REASON_REQUIRED = 'Ingrese el motivo de la baja';

function WarningIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
    </svg>
  );
}

type Props = {
  client: ClientListItem;
  // Debe rechazar con un Error cuyo mensaje se muestra en el diálogo (por ejemplo, el de la API).
  onConfirm: (reason: string) => Promise<void>;
  onCancel: () => void;
};

// Confirmación de la baja definitiva de un cliente con motivo obligatorio (HU-03).
export function ClientDeactivateModal({ client, onConfirm, onCancel }: Props) {
  const reasonId = useId();
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function confirm() {
    const trimmed = reason.trim();
    if (!trimmed) {
      setReasonError(REASON_REQUIRED);
      return;
    }
    setSubmitting(true);
    setApiError(null);
    try {
      await onConfirm(trimmed);
    } catch (cause: unknown) {
      setApiError(cause instanceof Error ? cause.message : 'No se pudo dar de baja al cliente.');
      setSubmitting(false);
    }
  }

  return (
    <ConfirmDialog
      open
      title="Dar de baja cliente"
      tone="danger"
      icon={<WarningIcon />}
      confirmLabel="Confirmar baja"
      submitting={submitting}
      onConfirm={() => void confirm()}
      onCancel={onCancel}
    >
      <div className="clients-dialog__summary">
        <div className="clients-dialog__client">
          <strong>{client.firstName} {client.lastName}</strong>
          <span>{client.email}</span>
        </div>
        <div className="clients-dialog__transition">
          <ClientStatusTag status={client.status} />
          <span className="clients-dialog__arrow" aria-hidden="true">→</span>
          <ClientStatusTag status="DEACTIVATED" />
        </div>
      </div>

      <p className="clients-dialog__description">
        La baja es definitiva: el cliente no podrá usarse en nuevas transacciones. Su información, sus mascotas y su
        historial se conservan en modo de solo lectura.
      </p>

      <div className="vm-field">
        <label className="vm-field__label" htmlFor={reasonId}>
          Motivo de la baja<b className="vm-field__required"> *</b>
        </label>
        <textarea
          id={reasonId}
          rows={3}
          maxLength={DEACTIVATION_REASON_MAX}
          value={reason}
          disabled={submitting}
          placeholder="Ej.: el cliente se trasladó a otra ciudad"
          aria-invalid={Boolean(reasonError)}
          aria-describedby={`${reasonId}-help`}
          onChange={(event) => {
            setReason(event.target.value.slice(0, DEACTIVATION_REASON_MAX));
            setReasonError(null);
          }}
        />
        <small id={`${reasonId}-help`} className={reasonError ? 'vm-field__error' : 'vm-field__hint'}>
          {reasonError ?? `${reason.length}/${DEACTIVATION_REASON_MAX}`}
        </small>
      </div>

      {apiError && <div className="clients-alert" role="alert">{apiError}</div>}
    </ConfirmDialog>
  );
}
