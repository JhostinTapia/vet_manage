import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  CalendarIcon,
  GenderIcon,
  HeartIcon,
  InfoIcon,
  PaletteIcon,
  PawIcon,
  RulerIcon,
  ScaleIcon,
  TagIcon,
} from '../../../common/components/icons';
import { EmptyState } from '../../../common/ui';
import { useAuth } from '../../auth/auth-context';
import { PatientVaccinationsSection } from '../../vaccinations/components/patient-vaccinations-section';
import { ClinicalHistoryCard } from '../components/clinical-history-card';
import { PatientEditPanel } from '../components/patient-edit-panel';
import { PatientStatusTag } from '../components/patient-status-tag';
import { getPetTone } from '../utils/patient-tone';
import { patientApi } from '../services/patient.service';
import { GENDER_LABELS, REPRODUCTIVE_STATUS_LABELS, type PatientSearchItem } from '../types';
import { formatPatientAge } from '../utils/patient-age';
import './patient-record-page.css';

type RecordTab = 'historia' | 'vacunacion' | 'desparasitacion' | 'datos';

type LoadState =
  | { status: 'loading' }
  | { status: 'not_found' }
  | { status: 'error'; message: string }
  | { status: 'ready'; patient: PatientSearchItem };

function EditIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 20h4L19 9l-4-4L4 16v4z" />
    </svg>
  );
}

function ownerInitials(firstName: string, lastName: string): string {
  return `${firstName.trim()[0] ?? ''}${lastName.trim()[0] ?? ''}`.toUpperCase() || '?';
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

export function PatientRecordPage() {
  const { patientId } = useParams<{ patientId: string }>();
  if (!patientId) {
    return (
      <section className="patient-record-page vm-scope">
        <div className="vm-card">
          <EmptyState
            title="Paciente no encontrado"
            action={<Link className="vm-btn vm-btn--secondary" to="/pets">Volver a pacientes</Link>}
          />
        </div>
      </section>
    );
  }
  return <PatientRecordPageContent key={patientId} patientId={patientId} />;
}

function PatientRecordPageContent({ patientId }: { patientId: string }) {
  const { hasPermission } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [editing, setEditing] = useState(false);

  const canReadHistory = hasPermission('medical-history:read');
  const canCreateHistory = hasPermission('medical-history:create');
  const canReadVaccinations = hasPermission('vaccinations:read');
  const canUpdate = hasPermission('pets:update');

  const availableTabs: { value: RecordTab; label: string }[] = [
    ...(canReadHistory ? [{ value: 'historia' as const, label: 'Historia clínica' }] : []),
    ...(canReadVaccinations ? [{ value: 'vacunacion' as const, label: 'Vacunación' }] : []),
    { value: 'desparasitacion' as const, label: 'Desparasitación' },
    { value: 'datos' as const, label: 'Datos del paciente' },
  ];

  const requestedTab = searchParams.get('tab') as RecordTab | null;
  const activeTab: RecordTab =
    requestedTab && availableTabs.some((t) => t.value === requestedTab)
      ? requestedTab
      : availableTabs[0].value;

  const setTab = (next: RecordTab) => {
    setSearchParams({ tab: next }, { replace: true });
  };

  useEffect(() => {
    let cancelled = false;
    patientApi
      .findById(patientId)
      .then((patient) => {
        if (!cancelled) setState({ status: 'ready', patient });
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        const status = (cause as { status?: number })?.status;
        if (status === 404) {
          setState({ status: 'not_found' });
        } else {
          setState({
            status: 'error',
            message: cause instanceof Error ? cause.message : 'No se pudo cargar la ficha del paciente.',
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [patientId]);

  if (state.status === 'loading') {
    return (
      <section className="patient-record-page vm-scope">
        <div className="vm-card patient-record__card">
          <p className="patient-record__muted">Cargando ficha del paciente…</p>
        </div>
      </section>
    );
  }

  if (state.status === 'not_found') {
    return (
      <section className="patient-record-page vm-scope">
        <div className="vm-card">
          <EmptyState
            title="Paciente no encontrado"
            description="El paciente que buscas no existe o fue eliminado."
            action={<Link className="vm-btn vm-btn--secondary" to="/pets">Volver a pacientes</Link>}
          />
        </div>
      </section>
    );
  }

  if (state.status === 'error') {
    return (
      <section className="patient-record-page vm-scope">
        <div className="vm-card patient-record__card">
          <div className="patients-alert" role="alert">{state.message}</div>
        </div>
      </section>
    );
  }

  const { patient } = state;
  const isDeactivated = patient.status === 'DEACTIVATED';
  const canEditData = canUpdate && !isDeactivated && patient.client.status !== 'DEACTIVATED';
  const tone = isDeactivated ? 'muted' : getPetTone(patient.name);

  return (
    <section className="patient-record-page vm-scope">
      <nav className="patient-record__breadcrumb" aria-label="Ruta de navegación">
        <Link to="/pets">Pacientes</Link>
        <span aria-hidden="true">/</span>
        <span>{patient.name}</span>
      </nav>

      <section className="vm-card patient-record__hero">
        <div className="patient-record__hero-top-row">
          <div className="patient-record__hero-main">
            <span className={`patient-record__avatar patient-avatar--${tone}`} aria-hidden="true">
              <PawIcon size={30} />
            </span>
            <div className="patient-record__hero-info">
              <div className="patient-record__hero-title-row">
                <h1 className="patient-record__name">{patient.name}</h1>
                <PatientStatusTag status={patient.status} />
                <span className="patient-panel__code vm-table__num">{patient.code}</span>
              </div>
              <div className="patient-record__hero-meta">
                {patient.species.name} · {patient.breed.name} · {GENDER_LABELS[patient.gender]} · {formatPatientAge(patient.birthDate)} · <span className="vm-table__num">{patient.weightKg} kg</span>
              </div>
              <div className="patient-record__hero-owner">
                Propietario:{' '}
                <Link to="/clients" className="patient-record__owner-link">
                  {patient.client.firstName} {patient.client.lastName}
                </Link>
                {' · '}
                <span className="vm-table__num">Cédula {patient.client.identification}</span>
              </div>
            </div>
          </div>

          {canEditData && (
            <div className="patient-record__hero-actions">
              <button type="button" className="vm-btn vm-btn--secondary" onClick={() => setEditing(true)}>
                <EditIcon />
                Editar datos
              </button>
            </div>
          )}
        </div>

        <div className="patient-record__tabs" role="tablist" aria-label="Secciones de la ficha del paciente">
          {availableTabs.map((tab) => (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.value}
              className="patient-record__tab"
              onClick={() => setTab(tab.value)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {patient.status !== 'ACTIVE' && (
        <div className="patient-record__status-banner" role="note">
          <InfoIcon size={16} />
          <span>
            {isDeactivated
              ? 'Este paciente está dado de baja. Su historia clínica y vacunaciones se muestran en solo lectura.'
              : 'Este paciente está inactivo. Su historia clínica y vacunaciones se muestran en solo lectura hasta que vuelva a estar activo.'}
          </span>
        </div>
      )}

      {activeTab === 'historia' && canReadHistory && (
        <ClinicalHistoryCard patient={patient} canCreate={canCreateHistory} />
      )}

      {activeTab === 'vacunacion' && canReadVaccinations && (
        <PatientVaccinationsSection key={patient.id} patient={patient} />
      )}

      {activeTab === 'desparasitacion' && (
        /* TODO(sprint-4): reemplazar con <PatientDewormingSection patient={patient} /> */
        <section className="vm-card patient-record__card" aria-label="Desparasitación">
          <EmptyState
            title="Desparasitación próximamente"
            description="Aquí se mostrará el esquema y registro de desparasitaciones del paciente en el siguiente sprint."
          />
        </section>
      )}

      {activeTab === 'datos' && (
        <section className="vm-card patient-record__card patient-record__datos">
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

          <div className="patient-record__datos-columns">
            <div className="patient-record__datos-col">
              <h3 className="patient-record__section-title">Identificación y características</h3>
              <dl className="patient-record__info-list">
                <div className="patient-record__info-row">
                  <span className="patient-record__info-icon" aria-hidden="true"><PawIcon size={15} /></span>
                  <div className="patient-record__info-copy">
                    <dt>Nombre</dt>
                    <dd>{patient.name}</dd>
                  </div>
                </div>
                <div className="patient-record__info-row">
                  <span className="patient-record__info-icon" aria-hidden="true"><TagIcon size={15} /></span>
                  <div className="patient-record__info-copy">
                    <dt>Especie y raza</dt>
                    <dd>{patient.species.name} · {patient.breed.name}</dd>
                  </div>
                </div>
                <div className="patient-record__info-row">
                  <span className="patient-record__info-icon" aria-hidden="true"><GenderIcon size={15} /></span>
                  <div className="patient-record__info-copy">
                    <dt>Sexo</dt>
                    <dd>{GENDER_LABELS[patient.gender]}</dd>
                  </div>
                </div>
                <div className="patient-record__info-row">
                  <span className="patient-record__info-icon" aria-hidden="true"><CalendarIcon size={15} /></span>
                  <div className="patient-record__info-copy">
                    <dt>Fecha de nacimiento</dt>
                    <dd className="vm-table__num">{patient.birthDate} ({formatPatientAge(patient.birthDate)})</dd>
                  </div>
                </div>
                <div className="patient-record__info-row">
                  <span className="patient-record__info-icon" aria-hidden="true"><HeartIcon size={15} /></span>
                  <div className="patient-record__info-copy">
                    <dt>Estado reproductivo</dt>
                    <dd>{REPRODUCTIVE_STATUS_LABELS[patient.reproductiveStatus]}</dd>
                  </div>
                </div>
                <div className="patient-record__info-row">
                  <span className="patient-record__info-icon" aria-hidden="true"><PaletteIcon size={15} /></span>
                  <div className="patient-record__info-copy">
                    <dt>Color o señas particulares</dt>
                    <dd>{patient.color ?? 'No registrado'}</dd>
                  </div>
                </div>
              </dl>
            </div>

            <div className="patient-record__datos-col">
              <h3 className="patient-record__section-title">Propietario y medidas</h3>
              <div className="patient-record__owner-card">
                <span className="patient-record__owner-avatar" aria-hidden="true">
                  {ownerInitials(patient.client.firstName, patient.client.lastName)}
                </span>
                <div className="patient-record__owner-copy">
                  <strong>{patient.client.firstName} {patient.client.lastName}</strong>
                  <span className="vm-table__num">Cédula {patient.client.identification}</span>
                </div>
                <Link to="/clients" className="vm-btn vm-btn--secondary vm-btn--sm">Ver clientes</Link>
              </div>

              <dl className="patient-record__info-list">
                <div className="patient-record__info-row">
                  <span className="patient-record__info-icon" aria-hidden="true"><ScaleIcon size={15} /></span>
                  <div className="patient-record__info-copy">
                    <dt>Peso</dt>
                    <dd className="vm-table__num">{patient.weightKg} kg</dd>
                  </div>
                </div>
                <div className="patient-record__info-row">
                  <span className="patient-record__info-icon" aria-hidden="true"><RulerIcon size={15} /></span>
                  <div className="patient-record__info-copy">
                    <dt>Talla</dt>
                    <dd className="vm-table__num">{patient.heightCm} cm</dd>
                  </div>
                </div>
                <div className="patient-record__info-row">
                  <span className="patient-record__info-icon" aria-hidden="true"><TagIcon size={15} /></span>
                  <div className="patient-record__info-copy">
                    <dt>Código de paciente</dt>
                    <dd className="vm-table__num">{patient.code}</dd>
                  </div>
                </div>
              </dl>
            </div>
          </div>
        </section>
      )}

      <PatientEditPanel
        patient={editing ? patient : null}
        onSaved={(updated) => {
          setState({ status: 'ready', patient: updated });
          setEditing(false);
        }}
        onClose={() => setEditing(false)}
      />
    </section>
  );
}
