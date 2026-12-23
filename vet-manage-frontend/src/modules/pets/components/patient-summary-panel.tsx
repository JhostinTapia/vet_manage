import { Link } from 'react-router-dom';
import {
  ArrowRightIcon,
  CalendarIcon,
  GenderIcon,
  HeartIcon,
  InfoIcon,
  PaletteIcon,
  PawIcon,
  UserIcon,
} from '../../../common/components/icons';
import { SidePanel } from '../../../common/ui';
import { GENDER_LABELS, REPRODUCTIVE_STATUS_LABELS, type PatientSearchItem } from '../types';
import { formatPatientAge } from '../utils/patient-age';
import { getPetTone } from '../utils/patient-tone';
import { PatientStatusTag } from './patient-status-tag';

export type PatientSummaryPermissions = {
  canUpdate: boolean;
  canInactivate: boolean;
  canActivate: boolean;
  canDeactivate: boolean;
};

type PatientSummaryPanelProps = {
  patient: PatientSearchItem | null;
  permissions: PatientSummaryPermissions;
  onEdit: (patient: PatientSearchItem) => void;
  onInactivate: (patient: PatientSearchItem) => void;
  onActivate: (patient: PatientSearchItem) => void;
  onDeactivate: (patient: PatientSearchItem) => void;
  onClose: () => void;
};

function EditActionIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
}

function InactivateActionIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9v6M14.5 9v6" />
    </svg>
  );
}

function ActivateActionIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="m8.5 12.2 2.4 2.4 4.8-5" />
    </svg>
  );
}

function DeactivateActionIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="M19 6l-1 14H6L5 6" />
      <line x1="10" y1="11" x2="10" y2="17" />
      <line x1="14" y1="11" x2="14" y2="17" />
    </svg>
  );
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('es-EC', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function PatientSummaryPanel({
  patient,
  permissions,
  onEdit,
  onInactivate,
  onActivate,
  onDeactivate,
  onClose,
}: PatientSummaryPanelProps) {
  if (!patient) return null;

  const isDeactivated = patient.status === 'DEACTIVATED';
  const clientDeactivated = patient.client.status === 'DEACTIVATED';
  const canEdit = permissions.canUpdate && !isDeactivated && !clientDeactivated;
  const canInactivate = permissions.canInactivate && patient.status === 'ACTIVE';
  const canActivate = permissions.canActivate && patient.status === 'INACTIVE' && patient.client.status === 'ACTIVE';
  const canDeactivate = permissions.canDeactivate && !isDeactivated;
  const hasActions = canEdit || canInactivate || canActivate || canDeactivate;

  const activationBlockedReason = (() => {
    if (!permissions.canActivate || patient.status !== 'INACTIVE') return null;
    if (patient.client.status === 'DEACTIVATED') {
      return 'El cliente está dado de baja: este paciente no se puede activar.';
    }
    if (patient.client.status === 'INACTIVE') {
      return 'Active primero al cliente para poder activar a este paciente.';
    }
    return null;
  })();

  const tone = isDeactivated ? 'muted' : getPetTone(patient.name);

  const header = (
    <div className="patient-panel__header-main">
      <div className="patient-panel__avatar-ring">
        <span className={`patient-avatar patient-avatar--lg patient-avatar--${tone}`} aria-hidden="true">
          <PawIcon size={20} />
        </span>
      </div>
      <div className="patient-panel__identity">
        <span className="patient-panel__eyebrow">Resumen del paciente</span>
        <h2 className="patient-panel__name">{patient.name}</h2>
        <div className="patient-panel__meta">
          <PatientStatusTag status={patient.status} />
          <span className="patient-panel__code vm-table__num">{patient.code}</span>
        </div>
      </div>
    </div>
  );

  const footer = hasActions ? (
    <div className="patient-panel__footer-actions">
      {canEdit && (
        <button type="button" className="vm-btn patient-panel__btn-edit" onClick={() => onEdit(patient)}>
          <EditActionIcon />
          Editar
        </button>
      )}
      {canInactivate && (
        <button type="button" className="vm-btn patient-panel__btn-inactivate" onClick={() => onInactivate(patient)}>
          <InactivateActionIcon />
          Inactivar
        </button>
      )}
      {canActivate && (
        <button type="button" className="vm-btn vm-btn--primary" onClick={() => onActivate(patient)}>
          <ActivateActionIcon />
          Activar
        </button>
      )}
      {canDeactivate && (
        <button type="button" className="vm-btn vm-btn--danger" onClick={() => onDeactivate(patient)}>
          <DeactivateActionIcon />
          Dar de baja
        </button>
      )}
    </div>
  ) : undefined;

  return (
    <SidePanel
      open
      onClose={onClose}
      ariaLabel={`Resumen de ${patient.name}`}
      header={header}
      footer={footer}
    >
      <Link className="vm-btn vm-btn--primary patient-panel__open-record" to={`/pets/${patient.id}`}>
        Abrir ficha clínica
        <ArrowRightIcon size={15} />
      </Link>

      <div className="patient-panel__metrics">
        <div className="patient-panel__metric">
          <span>Peso</span>
          <strong className="vm-table__num">{patient.weightKg} kg</strong>
        </div>
        <div className="patient-panel__metric">
          <span>Talla</span>
          <strong className="vm-table__num">{patient.heightCm} cm</strong>
        </div>
        <div className="patient-panel__metric">
          <span>Edad</span>
          <strong className="vm-table__num">{formatPatientAge(patient.birthDate)}</strong>
        </div>
      </div>

      {isDeactivated && (
        <div className="patient-panel__deactivation-card">
          <div className="patient-panel__deactivation-title">
            <InfoIcon size={16} />
            <span>Paciente dado de baja</span>
          </div>
          <dl className="patient-panel__deactivation" aria-label="Datos de la baja">
            <div><dt>Fecha de baja</dt><dd>{formatDate(patient.deactivatedAt)}</dd></div>
            <div><dt>Responsable</dt><dd>{patient.deactivatedBy ?? '—'}</dd></div>
            <div><dt>Motivo</dt><dd>{patient.deactivationReason ?? '—'}</dd></div>
          </dl>
        </div>
      )}

      {activationBlockedReason && (
        <p className="patient-panel__notice" role="note">{activationBlockedReason}</p>
      )}

      <section className="patient-panel__section" aria-label="Datos del paciente">
        <h3 className="patient-panel__section-title">Datos del paciente</h3>
        <dl className="patient-panel__info-list">
          <div className="patient-panel__info-row">
            <span className="patient-panel__info-icon"><PawIcon size={15} /></span>
            <div className="patient-panel__info-copy">
              <dt>Especie y raza</dt>
              <dd>{patient.species.name} · {patient.breed.name}</dd>
            </div>
          </div>
          <div className="patient-panel__info-row">
            <span className="patient-panel__info-icon"><GenderIcon size={15} /></span>
            <div className="patient-panel__info-copy">
              <dt>Sexo</dt>
              <dd>{GENDER_LABELS[patient.gender]}</dd>
            </div>
          </div>
          <div className="patient-panel__info-row">
            <span className="patient-panel__info-icon"><HeartIcon size={15} /></span>
            <div className="patient-panel__info-copy">
              <dt>Estado reproductivo</dt>
              <dd>{REPRODUCTIVE_STATUS_LABELS[patient.reproductiveStatus]}</dd>
            </div>
          </div>
          <div className="patient-panel__info-row">
            <span className="patient-panel__info-icon"><PaletteIcon size={15} /></span>
            <div className="patient-panel__info-copy">
              <dt>Color</dt>
              <dd>{patient.color ?? 'No registrado'}</dd>
            </div>
          </div>
          <div className="patient-panel__info-row">
            <span className="patient-panel__info-icon"><CalendarIcon size={15} /></span>
            <div className="patient-panel__info-copy">
              <dt>Fecha de nacimiento</dt>
              <dd className="vm-table__num">{patient.birthDate}</dd>
            </div>
          </div>
        </dl>
      </section>

      <section className="patient-panel__section" aria-label="Propietario">
        <h3 className="patient-panel__section-title">Propietario</h3>
        <div className="patient-panel__owner-row">
          <span className="patient-panel__info-icon"><UserIcon size={15} /></span>
          <div className="patient-panel__owner-copy">
            <strong>{patient.client.firstName} {patient.client.lastName}</strong>
            <span className="vm-table__num">Cédula · {patient.client.identification}</span>
          </div>
          <PatientStatusTag status={patient.client.status} />
        </div>
      </section>
    </SidePanel>
  );
}
