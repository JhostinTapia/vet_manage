import { useEffect, useId, useState, type FormEvent } from 'react';
import { CheckIcon } from '../../../common/components/icons';
import { useToast } from '../../../common/components/toast-context';
import { EmptyState, SidePanel } from '../../../common/ui';
import { ApiError } from '../../../infrastructure/api/http-client';
import { clinicalHistoryApi } from '../services/clinical-history.service';
import type { ClinicalHistoryView, PatientSearchItem } from '../types';

type Props = {
  patient: PatientSearchItem;
  canCreate: boolean;
};

const MIN = 10;
const MAX = 150;
const FORBIDDEN_SYMBOLS = /["'()#\-<>`]/;
const LETTERS = /\p{L}/u;

const QUICK_CHIPS = [
  { label: '+ Alergia', snippet: 'Alergia a ' },
  { label: '+ Cirugía previa', snippet: 'Cirugía previa: ' },
  { label: '+ Tratamiento previo', snippet: 'Tratamiento previo: ' },
] as const;

const fieldError = (value: string) => {
  const normalized = value.trim();
  if (normalized.length === 0) return 'Por favor, complete todos los campos obligatorios';
  if (normalized.length < MIN || normalized.length > MAX) return 'El campo debe tener entre 10 y 150 caracteres';
  if (FORBIDDEN_SYMBOLS.test(normalized)) {
    return 'El antecedente debe contener al menos 10 - 150 caracteres y texto descriptivo válido';
  }
  if (!LETTERS.test(normalized)) {
    return 'El antecedente debe contener al menos 10 caracteres y texto descriptivo válido';
  }
  return null;
};

const formatDateTime = (value: string) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getDate())}-${pad(date.getMonth() + 1)}-${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

function HistoryDocIcon({ withPlus = false }: { withPlus?: boolean }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7 3.5h7l4 4v13H7z" />
      {withPlus ? (
        <path d="M14 3.5v4h4M10 12.5h5M12.5 10v5" />
      ) : (
        <path d="M14 3.5v4h4M10 12.5h5M10 16h5" />
      )}
    </svg>
  );
}

type HistoryState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; view: ClinicalHistoryView };

export function ClinicalHistoryCard({ patient, canCreate }: Props) {
  return <ClinicalHistoryCardContent key={patient.id} patient={patient} canCreate={canCreate} />;
}

function ClinicalHistoryCardContent({ patient, canCreate }: Props) {
  const { showToast } = useToast();
  const correctionFormId = useId();
  const [state, setState] = useState<HistoryState>({ status: 'loading' });
  const [showCorrectionPanel, setShowCorrectionPanel] = useState(false);
  const [antecedents, setAntecedents] = useState('');
  const [currentStatus, setCurrentStatus] = useState('');
  const [correctionReason, setCorrectionReason] = useState('');
  const [correctionAntecedents, setCorrectionAntecedents] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{
    antecedents?: string;
    currentStatus?: string;
    reason?: string;
    correctionAntecedents?: string;
  }>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    clinicalHistoryApi
      .getByPatient(patient.id)
      .then((view) => {
        if (!cancelled) setState({ status: 'ready', view });
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setState({
            status: 'error',
            message: cause instanceof Error ? cause.message : 'No se pudo cargar la historia clínica.',
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [patient.id]);

  const appendQuickSnippet = (snippet: string) => {
    setAntecedents((current) => {
      const trimmed = current.trim();
      const next = trimmed ? `${trimmed}; ${snippet}` : snippet;
      return next.slice(0, MAX);
    });
    setFieldErrors((c) => ({ ...c, antecedents: undefined }));
  };

  const submitRegister = async (event: FormEvent) => {
    event.preventDefault();
    const errors = {
      antecedents: fieldError(antecedents) ?? undefined,
      currentStatus: fieldError(currentStatus) ?? undefined,
    };
    setFieldErrors(errors);
    if (errors.antecedents || errors.currentStatus) return;

    setSaving(true);
    try {
      const created = await clinicalHistoryApi.register(patient.id, {
        antecedents: antecedents.trim(),
        currentStatus: currentStatus.trim(),
      });
      setState({
        status: 'ready',
        view: { clinicalHistory: created, canRegister: false, canCorrect: patient.status === 'ACTIVE' },
      });
      showToast('Historia clínica registrada exitosamente', 'success');
    } catch (cause) {
      const message = cause instanceof ApiError ? cause.message : 'No se pudo registrar la historia clínica.';
      showToast(message, 'error');
      if (cause instanceof ApiError) {
        const fe: typeof fieldErrors = {};
        if (cause.errors.includes('antecedents')) fe.antecedents = message;
        if (cause.errors.includes('currentStatus')) fe.currentStatus = message;
        setFieldErrors(fe);
      }
    } finally {
      setSaving(false);
    }
  };

  const submitCorrection = async (event: FormEvent) => {
    event.preventDefault();
    const errors = {
      reason: fieldError(correctionReason) ?? undefined,
      correctionAntecedents: fieldError(correctionAntecedents) ?? undefined,
    };
    setFieldErrors((current) => ({ ...current, ...errors }));
    if (errors.reason || errors.correctionAntecedents) return;

    setSaving(true);
    try {
      const updated = await clinicalHistoryApi.correct(patient.id, {
        reason: correctionReason.trim(),
        antecedents: correctionAntecedents.trim(),
      });
      setState({
        status: 'ready',
        view: { clinicalHistory: updated, canRegister: false, canCorrect: patient.status === 'ACTIVE' },
      });
      setShowCorrectionPanel(false);
      setCorrectionReason('');
      setCorrectionAntecedents('');
      setFieldErrors({});
      showToast('Corrección de antecedentes registrada exitosamente', 'success');
    } catch (cause) {
      const message = cause instanceof ApiError ? cause.message : 'No se pudo registrar la corrección.';
      showToast(message, 'error');
      if (cause instanceof ApiError) {
        const fe: typeof fieldErrors = {};
        if (cause.errors.includes('reason')) fe.reason = message;
        if (cause.errors.includes('antecedents')) fe.correctionAntecedents = message;
        setFieldErrors((current) => ({ ...current, ...fe }));
      }
    } finally {
      setSaving(false);
    }
  };

  if (state.status === 'loading') {
    return (
      <div className="vm-card patient-record__card">
        <p className="patient-record__muted">Cargando historia clínica…</p>
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="vm-card patient-record__card">
        <div className="patients-alert" role="alert">{state.message}</div>
      </div>
    );
  }

  const { view } = state;
  const history = view.clinicalHistory;
  const canRegister = canCreate && patient.status === 'ACTIVE' && view.canRegister;
  const canCorrect = canCreate && patient.status === 'ACTIVE' && view.canCorrect;
  const sortedCorrections = history
    ? [...history.corrections].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    : [];

  return (
    <div className="clinical-history">
      {history ? (
        <section className="vm-card clinical-history-card" aria-labelledby="hc-title">
          <div className="clinical-history__header">
            <div className="clinical-history__header-main">
              <span className="clinical-history__icon" aria-hidden="true">
                <HistoryDocIcon />
              </span>
              <div>
                <h2 id="hc-title" className="clinical-history__title">
                  Historia clínica <span className="vm-table__num">{history.historyNumber}</span>
                </h2>
                <div className="clinical-history__subtitle">
                  Abierta el <span className="vm-table__num">{formatDateTime(history.createdAt)}</span> por {history.createdByName}
                </div>
              </div>
            </div>
            {canCorrect && (
              <button
                type="button"
                className="vm-btn vm-btn--secondary vm-btn--sm"
                onClick={() => {
                  setFieldErrors({});
                  setShowCorrectionPanel(true);
                }}
              >
                Corregir antecedentes
              </button>
            )}
          </div>

          <div className="clinical-history__band">
            <div className="clinical-history__band-col">
              <h3>{sortedCorrections.length > 0 ? 'Antecedentes (original)' : 'Antecedentes'}</h3>
              <p>{history.antecedents}</p>
            </div>
            <div className="clinical-history__band-col">
              <h3>Estado al abrir la historia</h3>
              <p>{history.currentStatus}</p>
            </div>
          </div>

          {sortedCorrections.length > 0 && (
            <section className="clinical-history__corrections" aria-label="Correcciones registradas">
              <h3>Correcciones de antecedentes ({sortedCorrections.length})</h3>
              <ul className="clinical-history__corrections-list">
                {sortedCorrections.map((correction) => (
                  <li key={correction.id} className="clinical-history__correction-item">
                    <span className="clinical-history__correction-meta">
                      <span className="vm-table__num">{formatDateTime(correction.createdAt)}</span> · {correction.createdByName}
                    </span>
                    <span><b>Motivo:</b> {correction.reason}</span>
                    <span><b>Antecedentes corregidos:</b> {correction.antecedents}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </section>
      ) : canRegister ? (
        <section className="vm-card clinical-history__empty-form-card">
          <div className="clinical-history__empty-head">
            <span className="clinical-history__icon clinical-history__icon--lg" aria-hidden="true">
              <HistoryDocIcon withPlus />
            </span>
            <div>
              <h2>Abrir historia clínica</h2>
              <p>
                {patient.name} aún no tiene historia clínica. Se necesita para registrar atenciones. El número se genera al guardar.
              </p>
            </div>
          </div>

          <form className="clinical-history__form" onSubmit={submitRegister} noValidate>
            <div className="vm-field">
              <label className="vm-field__label" htmlFor="ch-antecedents">
                Antecedentes<b className="vm-field__required"> *</b>
              </label>
              <div className="clinical-history__chips">
                <span className="clinical-history__chips-label">Añadir rápido:</span>
                {QUICK_CHIPS.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    className="clinical-history__chip"
                    disabled={saving}
                    onClick={() => appendQuickSnippet(chip.snippet)}
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
              <textarea
                id="ch-antecedents"
                value={antecedents}
                maxLength={MAX}
                rows={3}
                disabled={saving}
                aria-invalid={Boolean(fieldErrors.antecedents)}
                onChange={(event) => {
                  setAntecedents(event.target.value);
                  setFieldErrors((c) => ({ ...c, antecedents: undefined }));
                }}
              />
              <div className="patients-dialog__meta">
                <small className={fieldErrors.antecedents ? 'vm-field__error' : 'vm-field__hint'}>
                  {fieldErrors.antecedents ?? 'Entre 10 y 150 caracteres, texto descriptivo.'}
                </small>
                <small className="vm-field__hint vm-table__num">{antecedents.trim().length}/{MAX}</small>
              </div>
            </div>

            <div className="vm-field">
              <label className="vm-field__label" htmlFor="ch-current-status">
                Estado actual<b className="vm-field__required"> *</b>
              </label>
              <textarea
                id="ch-current-status"
                value={currentStatus}
                maxLength={MAX}
                rows={2}
                disabled={saving}
                aria-invalid={Boolean(fieldErrors.currentStatus)}
                onChange={(event) => {
                  setCurrentStatus(event.target.value);
                  setFieldErrors((c) => ({ ...c, currentStatus: undefined }));
                }}
              />
              <div className="patients-dialog__meta">
                <small className={fieldErrors.currentStatus ? 'vm-field__error' : 'vm-field__hint'}>
                  {fieldErrors.currentStatus ?? 'Entre 10 y 150 caracteres, texto descriptivo.'}
                </small>
                <small className="vm-field__hint vm-table__num">{currentStatus.trim().length}/{MAX}</small>
              </div>
            </div>

            <div className="clinical-history__warn-banner">
              Después de guardar, los antecedentes solo se corrigen con un motivo y el texto original se conserva.
            </div>

            <div className="clinical-history__form-actions">
              <button type="submit" className="vm-btn vm-btn--primary" disabled={saving}>
                <CheckIcon size={15} />
                {saving ? 'Guardando…' : 'Registrar historia clínica'}
              </button>
            </div>
          </form>
        </section>
      ) : (
        <div className="vm-card patient-record__card">
          <EmptyState
            title="Sin historia clínica registrada"
            description={
              patient.status === 'DEACTIVATED'
                ? 'El paciente está dado de baja. El historial clínico se conserva en modo solo lectura.'
                : patient.status !== 'ACTIVE'
                  ? 'Solo se puede registrar historia clínica para pacientes activos.'
                  : 'Este paciente no tiene historia clínica registrada.'
            }
          />
        </div>
      )}

      {history && (
        <SidePanel
          open={showCorrectionPanel}
          onClose={() => {
            if (!saving) setShowCorrectionPanel(false);
          }}
          ariaLabel="Corregir antecedentes"
          closeDisabled={saving}
          header={
            <div className="patient-panel__identity">
              <span className="patient-panel__eyebrow">{history.historyNumber}</span>
              <h2 className="patient-panel__name">Corregir antecedentes</h2>
            </div>
          }
          footer={
            <div className="client-panel__footer-edit">
              <button
                type="button"
                className="vm-btn vm-btn--secondary"
                disabled={saving}
                onClick={() => setShowCorrectionPanel(false)}
              >
                Cancelar
              </button>
              <button
                type="submit"
                form={correctionFormId}
                className="vm-btn vm-btn--primary"
                disabled={saving}
              >
                <CheckIcon size={15} />
                {saving ? 'Guardando…' : 'Guardar corrección'}
              </button>
            </div>
          }
        >
          <div className="clinical-history__readonly">
            <span className="clinical-history__readonly-label">Texto actual</span>
            <p>{history.antecedents}</p>
          </div>

          <form id={correctionFormId} className="clinical-history__form" onSubmit={submitCorrection} noValidate>
            <div className="vm-field">
              <label className="vm-field__label" htmlFor="ch-corr-reason">
                Razón de la corrección<b className="vm-field__required"> *</b>
              </label>
              <textarea
                id="ch-corr-reason"
                value={correctionReason}
                maxLength={MAX}
                rows={3}
                disabled={saving}
                aria-invalid={Boolean(fieldErrors.reason)}
                onChange={(event) => {
                  setCorrectionReason(event.target.value);
                  setFieldErrors((c) => ({ ...c, reason: undefined }));
                }}
              />
              <div className="patients-dialog__meta">
                <small className={fieldErrors.reason ? 'vm-field__error' : 'vm-field__hint'}>
                  {fieldErrors.reason ?? 'Entre 10 y 150 caracteres'}
                </small>
                <small className="vm-field__hint vm-table__num">{correctionReason.trim().length}/{MAX}</small>
              </div>
            </div>

            <div className="vm-field">
              <label className="vm-field__label" htmlFor="ch-corr-antecedents">
                Antecedente corregido<b className="vm-field__required"> *</b>
              </label>
              <textarea
                id="ch-corr-antecedents"
                value={correctionAntecedents}
                maxLength={MAX}
                rows={4}
                disabled={saving}
                aria-invalid={Boolean(fieldErrors.correctionAntecedents)}
                onChange={(event) => {
                  setCorrectionAntecedents(event.target.value);
                  setFieldErrors((c) => ({ ...c, correctionAntecedents: undefined }));
                }}
              />
              <div className="patients-dialog__meta">
                <small className={fieldErrors.correctionAntecedents ? 'vm-field__error' : 'vm-field__hint'}>
                  {fieldErrors.correctionAntecedents ?? 'El texto original se conserva en el historial con tu usuario, fecha y hora.'}
                </small>
                <small className="vm-field__hint vm-table__num">{correctionAntecedents.trim().length}/{MAX}</small>
              </div>
            </div>
          </form>
        </SidePanel>
      )}
    </div>
  );
}
