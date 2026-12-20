import { Link } from 'react-router-dom';
import { InfoIcon } from '../../../common/components/icons';
import { GENDER_LABELS, type PatientSearchItem } from '../../pets/types';
import { formatPatientAge } from '../../pets/utils/patient-age';
import type { ClinicalAttentionContext } from '../../scheduling/appointments/types';
import { appointmentStatusLabel } from '../attention-rules';
import { SpeciesIllustration } from './species-illustration';

type Props = {
  context: ClinicalAttentionContext;
  patientDetail: PatientSearchItem | null;
  antecedents: string | null;
  canReadHistory: boolean;
  blockedReason: string;
  onBackClick: () => void;
};

function formatAppointmentDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('es-EC', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function AttentionPatientHeader({
  context,
  patientDetail,
  antecedents,
  canReadHistory,
  blockedReason,
  onBackClick,
}: Props) {
  const historyUrl = `/pets/${context.patient.id}?tab=historia`;
  const isInProgress = context.appointmentStatus === 'EN_CURSO';
  const showAntecedentsStrip = !blockedReason && Boolean(context.clinicalHistory && antecedents);

  return (
    <header className="ca-hero" aria-label="Paciente en atención">
      <div className="ca-hero__band">
        <svg className="ca-hero__watermark" aria-hidden="true" width="260" height="180" viewBox="0 0 260 180">
          <g fill="#fff">
            <ellipse cx="70" cy="70" rx="22" ry="28" />
            <ellipse cx="130" cy="45" rx="22" ry="28" />
            <ellipse cx="190" cy="70" rx="22" ry="28" />
            <path d="M130 100c-36 0-64 38-64 64 0 18 14 26 32 26 13 0 21-6 32-6s19 6 32 6c18 0 32-8 32-26 0-26-28-64-64-64z" />
          </g>
        </svg>

        <div className="ca-hero__left">
          <button
            type="button"
            className="ca-hero__back"
            aria-label="Volver a citas"
            title="Volver a citas"
            onClick={onBackClick}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
              <path d="M15 6l-6 6 6 6" />
            </svg>
          </button>

          <span className="ca-hero__avatar">
            <SpeciesIllustration speciesName={patientDetail?.species.name} size={62} />
          </span>

          <div className="ca-hero__identity">
            <div className="ca-hero__title-row">
              <h1>{context.patient.name}</h1>
              <span className={`ca-hero__status${isInProgress ? ' is-live' : ''}`}>
                <span className="ca-hero__status-dot" aria-hidden="true" />
                {appointmentStatusLabel(context.appointmentStatus)}
              </span>
            </div>

            <div className="ca-hero__pills">
              {patientDetail ? (
                <>
                  <span className="ca-hero__pill">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                      <circle cx="12" cy="12" r="8" />
                      <path d="M12 8v4l2.5 2.5" />
                    </svg>
                    {formatPatientAge(patientDetail.birthDate)}
                  </span>
                  <span className="ca-hero__pill vm-table__num">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                      <path d="M5 20h14l-2-11H7L5 20zM9 9a3 3 0 0 1 6 0" />
                    </svg>
                    {patientDetail.weightKg} kg
                  </span>
                  <span className="ca-hero__pill">
                    {patientDetail.species.name} · {patientDetail.breed.name} · {GENDER_LABELS[patientDetail.gender]}
                  </span>
                </>
              ) : (
                <span className="ca-hero__pill">
                  {context.patient.status === 'ACTIVE' ? 'Paciente activo' : context.patient.status === 'INACTIVE' ? 'Paciente inactivo' : 'Dado de baja'}
                </span>
              )}
            </div>
          </div>
        </div>

        <dl className="ca-hero__meta-box">
          <div>
            <dt>Cita</dt>
            <dd className="vm-table__num">{formatAppointmentDate(context.appointmentDate)}</dd>
          </div>
          <div>
            <dt>Propietario</dt>
            <dd>{context.client.name}</dd>
          </div>
          <div>
            <dt>Historia</dt>
            <dd className="vm-table__num">
              {context.clinicalHistory ? (
                canReadHistory ? (
                  <Link to={historyUrl} className="ca-hero__hc-link">
                    {context.clinicalHistory.historyNumber}
                  </Link>
                ) : (
                  context.clinicalHistory.historyNumber
                )
              ) : (
                'Sin historia clínica'
              )}
            </dd>
          </div>
        </dl>
      </div>

      {blockedReason ? (
        <div className="ca-hero__blocked" role="alert">
          <div className="ca-hero__blocked-copy">
            <InfoIcon size={16} />
            <span>{blockedReason}</span>
          </div>
          {!context.clinicalHistory ? (
            <Link to={historyUrl} className="vm-btn vm-btn--secondary vm-btn--sm">
              Registrar historia clínica
            </Link>
          ) : null}
        </div>
      ) : showAntecedentsStrip ? (
        <div className="ca-hero__antecedents">
          <div className="ca-hero__antecedents-copy">
            <span className="ca-hero__antecedents-icon" aria-hidden="true">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                <path d="M12 4 2.8 19.5h18.4L12 4z" />
                <path d="M12 10v4.2M12 17h.01" />
              </svg>
            </span>
            <span>
              <strong>Antecedentes</strong> · {antecedents}
            </span>
          </div>
          {canReadHistory ? (
            <Link to={historyUrl} className="ca-hero__antecedents-link">
              Ver historia
            </Link>
          ) : null}
        </div>
      ) : null}
    </header>
  );
}
