import { formatRegisteredAt } from '../schemas/vaccination';
import type { Vaccination, VaccinationChange } from '../types';
import { VaccinationHistory } from './vaccination-history';

type Props = {
  vaccination: Vaccination;
  changes: VaccinationChange[];
  historyState: 'loading' | 'ready' | 'error';
  onClose: () => void;
};

export function VaccinationDetail({ vaccination, changes, historyState, onClose }: Props) {
  const isVoided = vaccination.status === 'VOIDED';

  return (
    <section className="vaccination-detail" aria-labelledby="vaccination-detail-title">
      <header className="vaccination-detail__header">
        <h5 id="vaccination-detail-title">Detalle de vacunación</h5>
        <button type="button" className="button button--ghost button--small" onClick={onClose}>
          Cerrar detalle
        </button>
      </header>
      <dl className="vaccination-detail__fields">
        <div><dt>Fecha de aplicación</dt><dd>{vaccination.applicationDate}</dd></div>
        <div><dt>Vacuna</dt><dd>{vaccination.vaccineName}</dd></div>
        <div><dt>Laboratorio</dt><dd>{vaccination.laboratory}</dd></div>
        <div><dt>Lote</dt><dd>{vaccination.lot}</dd></div>
        <div><dt>Dosis</dt><dd>{vaccination.dose}</dd></div>
        <div><dt>Próxima vacuna</dt><dd>{vaccination.nextDoseDate ?? '—'}</dd></div>
        <div><dt>Observaciones</dt><dd>{vaccination.observations ?? '—'}</dd></div>
        <div><dt>Usuario que la aplicó</dt><dd>{vaccination.appliedBy.fullName}</dd></div>
        <div><dt>Fecha y hora de registro</dt><dd>{formatRegisteredAt(vaccination.registeredAt)}</dd></div>
        <div><dt>Estado</dt><dd>{isVoided ? 'Anulada' : 'Vigente'}</dd></div>
        {isVoided && (
          <>
            <div><dt>Motivo de anulación</dt><dd>{vaccination.voidReason ?? '—'}</dd></div>
            <div><dt>Usuario que anuló</dt><dd>{vaccination.voidedBy?.fullName ?? '—'}</dd></div>
            <div>
              <dt>Fecha y hora de anulación</dt>
              <dd>{vaccination.voidedAt ? formatRegisteredAt(vaccination.voidedAt) : '—'}</dd>
            </div>
          </>
        )}
      </dl>
      {isVoided && (
        <p className="vaccination-detail__voided-note">
          Esta vacunación no forma parte del esquema vigente del paciente.
        </p>
      )}
      <VaccinationHistory changes={changes} state={historyState} />
    </section>
  );
}
