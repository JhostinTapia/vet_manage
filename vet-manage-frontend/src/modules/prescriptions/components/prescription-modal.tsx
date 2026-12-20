import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useToast } from '../../../common/components/toast-context';
import { PRESCRIPTION_UNSAVED_CONFIRM } from '../hooks/use-prescription';
import { PrescriptionSection } from './prescription-section';

type Props = { appointmentId: string; onClose: () => void };

// Contenedor modal fino de PrescriptionSection (para usos fuera de la página de atención clínica).
export function PrescriptionModal({ appointmentId, onClose }: Props) {
  const { confirm } = useToast();
  const [dirty, setDirty] = useState(false);

  async function close() {
    if (dirty) {
      const accepted = await confirm(PRESCRIPTION_UNSAVED_CONFIRM, 'Cerrar sin guardar', 'danger', 'Seguir editando');
      if (!accepted) return;
    }
    onClose();
  }

  return createPortal(
    <div className="vm-dialog-backdrop" role="presentation" onClick={() => void close()}>
      <div
        className="vm-dialog rx-modal-shell vm-scope"
        role="dialog"
        aria-modal="true"
        aria-label="Receta médica"
        style={{ width: 'min(680px, 100%)', padding: 0, maxHeight: '90vh', overflowY: 'auto' }}
        onClick={(event) => event.stopPropagation()}
      >
        <PrescriptionSection appointmentId={appointmentId} onDirtyChange={setDirty} />
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            padding: '12px 22px 16px',
            borderTop: '1px solid var(--color-vm-border-subtle, #eef1f6)',
          }}
        >
          <button type="button" className="vm-btn vm-btn--secondary" onClick={() => void close()}>
            Cerrar
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
