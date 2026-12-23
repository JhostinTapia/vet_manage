import { useId } from 'react';
import { ConfirmDialog } from '../../../common/ui';
import { DEACTIVATION_REASON_MAX, type PatientStatusActions } from '../hooks/use-patient-status-actions';
import { PatientStatusTag } from './patient-status-tag';

function WarningIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
    </svg>
  );
}

export function PatientStatusDialogs({ actions }: { actions: PatientStatusActions }) {
  const reasonId = useId();
  const {
    inactivatingPatient,
    activatingPatient,
    deactivatingPatient,
    deactivationReason,
    setDeactivationReason,
    deactivationError,
    submitting,
    closeAll,
    confirmInactivate,
    confirmActivate,
    confirmDeactivate,
  } = actions;

  return (
    <>
      {inactivatingPatient && (
        <ConfirmDialog
          open
          title="Inactivar paciente"
          tone="primary"
          confirmLabel="Confirmar"
          submittingLabel="Inactivando…"
          submitting={submitting}
          onConfirm={() => void confirmInactivate()}
          onCancel={closeAll}
        >
          <div className="patients-dialog__summary">
            <div className="patients-dialog__identity">
              <strong>{inactivatingPatient.name}</strong>
              <span className="vm-table__num">{inactivatingPatient.code}</span>
            </div>
            <div className="patients-dialog__transition">
              <PatientStatusTag status="ACTIVE" />
              <span aria-hidden="true">→</span>
              <PatientStatusTag status="INACTIVE" />
            </div>
          </div>
          <p className="patients-dialog__text">
            El paciente no podrá ser seleccionado en nuevas citas mientras esté inactivo. Sus datos e historial clínico se conservarán.
          </p>
        </ConfirmDialog>
      )}

      {activatingPatient && (
        <ConfirmDialog
          open
          title="Activar paciente"
          tone="primary"
          confirmLabel="Sí, activar"
          submittingLabel="Activando…"
          submitting={submitting}
          onConfirm={() => void confirmActivate()}
          onCancel={closeAll}
        >
          <div className="patients-dialog__summary">
            <div className="patients-dialog__identity">
              <strong>{activatingPatient.name}</strong>
              <span className="vm-table__num">{activatingPatient.code}</span>
            </div>
            <div className="patients-dialog__transition">
              <PatientStatusTag status="INACTIVE" />
              <span aria-hidden="true">→</span>
              <PatientStatusTag status="ACTIVE" />
            </div>
          </div>
          <p className="patients-dialog__text">
            ¿Confirmas que deseas activar al paciente &ldquo;{activatingPatient.name}&rdquo;? Su estado pasará de Inactivo a Activo.
          </p>
        </ConfirmDialog>
      )}

      {deactivatingPatient && (
        <ConfirmDialog
          open
          title="Dar de baja paciente"
          tone="danger"
          icon={<WarningIcon />}
          confirmLabel="Confirmar baja"
          submittingLabel="Guardando…"
          submitting={submitting}
          onConfirm={() => void confirmDeactivate()}
          onCancel={closeAll}
        >
          <div className="patients-dialog__summary">
            <div className="patients-dialog__identity">
              <strong>{deactivatingPatient.name}</strong>
              <span className="vm-table__num">{deactivatingPatient.code}</span>
            </div>
            <div className="patients-dialog__transition">
              <PatientStatusTag status={deactivatingPatient.status} />
              <span aria-hidden="true">→</span>
              <PatientStatusTag status="DEACTIVATED" />
            </div>
          </div>
          <p className="patients-dialog__text">
            Esta acción es definitiva. El paciente no podrá usarse en nuevas transacciones ni reactivarse, pero su historial clínico se conservará en modo solo lectura.
          </p>
          <div className="vm-field">
            <label className="vm-field__label" htmlFor={reasonId}>
              Motivo de la baja<b className="vm-field__required"> *</b>
            </label>
            <textarea
              id={reasonId}
              aria-label="Motivo de la baja"
              rows={3}
              maxLength={DEACTIVATION_REASON_MAX}
              placeholder="Ej.: fallecimiento o traslado definitivo"
              value={deactivationReason}
              disabled={submitting}
              aria-invalid={Boolean(deactivationError)}
              onChange={(event) => setDeactivationReason(event.target.value)}
            />
            <div className="patients-dialog__meta">
              <small className={deactivationError ? 'vm-field__error' : 'vm-field__hint'}>
                {deactivationError ?? 'Obligatorio'}
              </small>
              <small className="vm-field__hint vm-table__num">
                {deactivationReason.length}/{DEACTIVATION_REASON_MAX}
              </small>
            </div>
          </div>
        </ConfirmDialog>
      )}
    </>
  );
}
