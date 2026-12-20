import { useEffect, useState } from 'react';
import { CalendarIcon, CheckIcon, InfoIcon, PlusIcon, TagIcon, UserIcon } from '../../../common/components/icons';
import { useToast } from '../../../common/components/toast-context';
import { EmptyState, SegmentedTabs, SidePanel, StatusTag } from '../../../common/ui';
import { useAuth } from '../../auth/auth-context';
import { formatRegisteredAt, sortVaccinations, VACCINATION_MESSAGES } from '../schemas/vaccination';
import { vaccinationsApi } from '../services/vaccinations-api';
import type { RegisterVaccinationDraft, UpdateVaccinationDraft, Vaccination, VaccinationChange } from '../types';
import { VaccinationEditForm } from './vaccination-edit-form';
import { VaccinationForm } from './vaccination-form';
import { VaccinationHistory } from './vaccination-history';
import './vaccinations.css';

type Props = {
  patient: {
    id: string;
    name: string;
    status: 'ACTIVE' | 'INACTIVE' | 'DEACTIVATED';
    birthDate: string;
    weightKg: number;
  };
};

type PanelTab = 'detail' | 'history';

const PANEL_TABS = [
  { value: 'detail', label: 'Detalle' },
  { value: 'history', label: 'Historial de cambios' },
] as const;

function VaccineBadgeIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m18 2 4 4" />
      <path d="m17 7 3-3" />
      <path d="M19 9 8.7 19.3c-1 1-2.5 1-3.4 0l-.6-.6c-1-1-1-2.5 0-3.4L15 5" />
      <path d="m9 11 4 4" />
      <path d="m5 19-3 3" />
      <path d="m14 4 6 6" />
    </svg>
  );
}

function EditIcon() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 1 1 3 3L7 19l-4 1 1-4 12.5-12.5z" />
    </svg>
  );
}

function parseDmyDate(dmy: string): Date | null {
  const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(dmy.trim());
  if (!match) return null;
  const date = new Date(Number(match[3]), Number(match[2]) - 1, Number(match[1]));
  return Number.isNaN(date.getTime()) ? null : date;
}

function getNextUpcomingDose(vaccinations: Vaccination[]): { vaccineName: string; nextDoseDate: string; daysText: string } | null {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  let best: { item: Vaccination; time: number; days: number } | null = null;

  for (const item of vaccinations) {
    if (item.status !== 'ACTIVE' || !item.nextDoseDate) continue;
    const parsed = parseDmyDate(item.nextDoseDate);
    if (!parsed) continue;
    const time = parsed.getTime();
    if (time < todayStart) continue;
    const days = Math.round((time - todayStart) / 86_400_000);
    if (!best || time < best.time) {
      best = { item, time, days };
    }
  }

  if (!best) return null;
  const daysText =
    best.days === 0 ? 'hoy' : best.days === 1 ? 'mañana' : `faltan ${best.days} días`;
  return {
    vaccineName: best.item.vaccineName,
    nextDoseDate: best.item.nextDoseDate!,
    daysText,
  };
}

// Sección «Vacunación» de la ficha del paciente (HU-21, HU-22, HU-23).
export function PatientVaccinationsSection({ patient }: Props) {
  const { hasPermission } = useAuth();
  const { showToast } = useToast();
  const canRead = hasPermission('vaccinations:read');
  const canCreate = hasPermission('vaccinations:create') && patient.status === 'ACTIVE';
  const canUpdate = hasPermission('vaccinations:update') && patient.status === 'ACTIVE';

  const [vaccinations, setVaccinations] = useState<Vaccination[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [panelTab, setPanelTab] = useState<PanelTab>('detail');
  const [changes, setChanges] = useState<VaccinationChange[]>([]);
  const [historyState, setHistoryState] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    if (!canRead) return;
    let active = true;
    vaccinationsApi
      .listByPatient(patient.id)
      .then((found) => {
        if (!active) return;
        setVaccinations(sortVaccinations(found));
        setState('ready');
      })
      .catch(() => {
        if (active) setState('error');
      });
    return () => {
      active = false;
    };
  }, [canRead, patient.id]);

  if (!canRead) return null;

  const register = async (draft: RegisterVaccinationDraft) => {
    const created = await vaccinationsApi.register(patient.id, draft);
    setVaccinations((current) => sortVaccinations([created, ...current]));
    setFormOpen(false);
    showToast(VACCINATION_MESSAGES.registered, 'success');
  };

  const loadHistory = async (vaccinationId: string) => {
    setHistoryState('loading');
    try {
      setChanges(await vaccinationsApi.listChanges(patient.id, vaccinationId));
      setHistoryState('ready');
    } catch {
      setHistoryState('error');
    }
  };

  const closePanel = () => {
    setDetailId(null);
    setEditingId(null);
    setChanges([]);
    setPanelTab('detail');
  };

  const openCreate = () => {
    closePanel();
    setFormOpen(true);
  };

  const openDetails = (vaccination: Vaccination) => {
    setFormOpen(false);
    setEditingId(null);
    setDetailId(vaccination.id);
    setPanelTab('detail');
    setChanges([]);
    void loadHistory(vaccination.id);
  };

  const openEdit = (vaccination: Vaccination) => {
    if (vaccination.status === 'VOIDED') {
      showToast(VACCINATION_MESSAGES.voided, 'error');
      return;
    }
    setFormOpen(false);
    setDetailId(vaccination.id);
    setEditingId(vaccination.id);
    setPanelTab('detail');
    void loadHistory(vaccination.id);
  };

  const saveEdit = async (draft: UpdateVaccinationDraft) => {
    if (!editingId) return;
    const updated = await vaccinationsApi.update(patient.id, editingId, draft);
    setVaccinations((current) => sortVaccinations(current.map((item) => (item.id === updated.id ? updated : item))));
    setEditingId(null);
    setDetailId(updated.id);
    setPanelTab('detail');
    showToast(VACCINATION_MESSAGES.updated, 'success');
    await loadHistory(updated.id);
  };

  const activeVaccination = vaccinations.find((item) => item.id === (editingId ?? detailId)) ?? null;
  const isEditing = Boolean(editingId && activeVaccination);
  const isVoided = activeVaccination?.status === 'VOIDED';
  const nextDose = state === 'ready' ? getNextUpcomingDose(vaccinations) : null;

  return (
    <div className="patient-vaccinations-wrap vm-scope">
      {nextDose && (
        <div className="patient-vaccinations__next-banner" role="status">
          <CalendarIcon size={18} />
          <span>
            <strong>Próxima dosis:</strong> {nextDose.vaccineName} el <span className="vm-table__num">{nextDose.nextDoseDate}</span> · {nextDose.daysText}
          </span>
        </div>
      )}

      <section className="vm-card patient-vaccinations" aria-labelledby="patient-vaccinations-title">
        <header className="patient-vaccinations__header">
          <div>
            <h4 id="patient-vaccinations-title">Esquema de vacunación</h4>
            <p className="patient-vaccinations__subtitle">De la más reciente a la más antigua</p>
          </div>
          {canCreate && (
            <button type="button" className="vm-btn vm-btn--primary vm-btn--sm" onClick={openCreate}>
              <PlusIcon size={14} />
              Registrar vacunación
            </button>
          )}
        </header>

        {state === 'loading' && <p className="patient-vaccinations__empty">Cargando vacunaciones…</p>}
        {state === 'error' && <p className="field-error patient-vaccinations__empty" role="alert">No se pudieron cargar las vacunaciones</p>}
        {state === 'ready' && vaccinations.length === 0 && (
          <EmptyState
            title="El paciente no tiene vacunaciones registradas"
            description="Registra la primera vacuna; aparecerá aquí en el esquema del paciente."
          />
        )}
        {state === 'ready' && vaccinations.length > 0 && (
          <div className="vm-table-wrap">
            <table className="vm-table patient-vaccinations__table" aria-label="Vacunaciones del paciente">
              <thead>
                <tr>
                  <th scope="col">Aplicación</th>
                  <th scope="col">Vacuna</th>
                  <th scope="col">Dosis</th>
                  <th scope="col">Próxima</th>
                  <th scope="col">Aplicada por</th>
                  <th scope="col">Estado</th>
                  <th scope="col" className="vm-table__actions-col">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {vaccinations.map((item) => (
                  <tr key={item.id} className={item.status === 'VOIDED' ? 'patient-vaccinations__row--voided' : undefined}>
                    <td className="vm-table__num">{item.applicationDate}</td>
                    <td>
                      <div className="patient-vaccinations__vaccine-cell">
                        <strong>{item.vaccineName}</strong>
                        <span>{item.laboratory} · Lote {item.lot}</span>
                      </div>
                    </td>
                    <td className="vm-table__num">{item.dose}</td>
                    <td className="vm-table__num">{item.nextDoseDate ?? '—'}</td>
                    <td>{item.appliedBy.fullName}</td>
                    <td>
                      <StatusTag tone={item.status === 'VOIDED' ? 'neutral' : 'success'}>
                        {item.status === 'VOIDED' ? 'Anulada' : 'Vigente'}
                      </StatusTag>
                    </td>
                    <td className="vm-table__actions-col">
                      <div className="patient-vaccinations__actions">
                        <button
                          type="button"
                          className="vm-btn vm-btn--secondary vm-btn--sm"
                          onClick={() => openDetails(item)}
                        >
                          Ver detalle
                        </button>
                        {canUpdate && item.status !== 'VOIDED' && (
                          <button
                            type="button"
                            className="vm-btn vm-btn--secondary vm-btn--sm"
                            aria-label={`Editar vacunación ${item.vaccineName}`}
                            title="Editar vacunación"
                            onClick={() => openEdit(item)}
                          >
                            <EditIcon />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <SidePanel
        open={formOpen}
        onClose={() => setFormOpen(false)}
        ariaLabel="Registrar vacunación"
        className="vaccination-panel"
        header={
          <div className="patient-panel__identity">
            <span className="patient-panel__eyebrow">Nueva vacuna</span>
            <h2 className="patient-panel__name">Registrar vacunación</h2>
            <span className="patient-edit-panel__subtitle">{patient.name}</span>
          </div>
        }
      >
        <VaccinationForm
          patientId={patient.id}
          patientName={patient.name}
          birthDate={patient.birthDate}
          weightKg={patient.weightKg}
          onSubmit={register}
          onCancel={() => setFormOpen(false)}
        />
      </SidePanel>

      <SidePanel
        open={Boolean(activeVaccination)}
        onClose={closePanel}
        className="vaccination-panel"
        ariaLabel={
          activeVaccination
            ? isEditing
              ? `Editar vacunación ${activeVaccination.vaccineName}`
              : `Detalle de vacunación ${activeVaccination.vaccineName}`
            : undefined
        }
        header={
          activeVaccination && (
            <div className="patient-panel__header-main">
              <div className="patient-panel__avatar-ring">
                <span className={`vaccination-panel__icon${isVoided ? ' vaccination-panel__icon--voided' : ''}`} aria-hidden="true">
                  <VaccineBadgeIcon />
                </span>
              </div>
              <div className="patient-panel__identity">
                <span className="patient-panel__eyebrow">
                  {isEditing ? 'Editar vacunación' : 'Detalle de vacunación'}
                </span>
                <h2 className="patient-panel__name">{activeVaccination.vaccineName}</h2>
                <div className="patient-panel__meta">
                  <StatusTag tone={isVoided ? 'neutral' : 'success'}>
                    {isVoided ? 'Anulada' : 'Vigente'}
                  </StatusTag>
                  <span className="patient-panel__code">{activeVaccination.laboratory}</span>
                </div>
              </div>
            </div>
          )
        }
        footer={
          activeVaccination && !isEditing ? (
            <div className="patient-vaccinations__panel-footer">
              <button type="button" className="vm-btn vm-btn--secondary" onClick={closePanel}>
                Cerrar
              </button>
              {canUpdate && !isVoided && (
                <button
                  type="button"
                  className="vm-btn vm-btn--primary"
                  onClick={() => openEdit(activeVaccination)}
                >
                  <EditIcon />
                  Editar vacunación
                </button>
              )}
            </div>
          ) : undefined
        }
      >
        {activeVaccination && isEditing && (
          <>
            <VaccinationEditForm
              patientId={patient.id}
              patientName={patient.name}
              vaccination={activeVaccination}
              birthDate={patient.birthDate}
              weightKg={patient.weightKg}
              onSubmit={saveEdit}
              onCancel={() => setEditingId(null)}
            />
            <VaccinationHistory
              state={historyState}
              changes={changes}
            />
          </>
        )}

        {activeVaccination && !isEditing && (
          <>
            <SegmentedTabs
              ariaLabel="Vistas de vacunación"
              value={panelTab}
              onChange={setPanelTab}
              options={PANEL_TABS}
            />

            {panelTab === 'detail' && (
              <section className="vaccination-detail" aria-label="Detalle de vacunación">
                <div className="vaccination-detail__metrics">
                  <div className="vaccination-detail__metric">
                    <span className="vaccination-detail__metric-label">Dosis</span>
                    <span className="vaccination-detail__metric-value vm-table__num">{activeVaccination.dose}</span>
                  </div>
                  <div className="vaccination-detail__metric">
                    <span className="vaccination-detail__metric-label">Aplicación</span>
                    <span className="vaccination-detail__metric-value vm-table__num">{activeVaccination.applicationDate}</span>
                  </div>
                  <div className={`vaccination-detail__metric${activeVaccination.nextDoseDate && !isVoided ? ' vaccination-detail__metric--accent' : ''}`}>
                    <span className="vaccination-detail__metric-label">Próxima dosis</span>
                    <span className="vaccination-detail__metric-value vm-table__num">{activeVaccination.nextDoseDate ?? 'Sin refuerzo'}</span>
                  </div>
                </div>

                {isVoided && (
                  <div className="vaccination-detail__voided-card">
                    <div className="vaccination-detail__voided-head">
                      <InfoIcon size={16} />
                      <p className="vaccination-detail__voided-note" role="note">
                        Esta vacunación no forma parte del esquema vigente del paciente.
                      </p>
                    </div>
                    <dl className="vaccination-detail__voided-meta">
                      <div><dt>Motivo</dt><dd>{activeVaccination.voidReason ?? '—'}</dd></div>
                      <div><dt>Anulada por</dt><dd>{activeVaccination.voidedBy?.fullName ?? '—'}</dd></div>
                      <div><dt>Fecha</dt><dd className="vm-table__num">{activeVaccination.voidedAt ? formatRegisteredAt(activeVaccination.voidedAt) : '—'}</dd></div>
                    </dl>
                  </div>
                )}

                <div className="vaccination-detail__section">
                  <h5 className="vaccination-detail__section-title">Detalles de la aplicación</h5>
                  <dl className="vaccination-detail__list">
                    <div className="vaccination-detail__row">
                      <span className="vaccination-detail__row-icon" aria-hidden="true"><TagIcon size={15} /></span>
                      <div className="vaccination-detail__row-copy">
                        <dt>Laboratorio</dt>
                        <dd>{activeVaccination.laboratory}</dd>
                      </div>
                    </div>
                    <div className="vaccination-detail__row">
                      <span className="vaccination-detail__row-icon" aria-hidden="true"><TagIcon size={15} /></span>
                      <div className="vaccination-detail__row-copy">
                        <dt>Lote</dt>
                        <dd className="vm-table__num">{activeVaccination.lot}</dd>
                      </div>
                    </div>
                    <div className="vaccination-detail__row">
                      <span className="vaccination-detail__row-icon" aria-hidden="true"><UserIcon size={15} /></span>
                      <div className="vaccination-detail__row-copy">
                        <dt>Responsable</dt>
                        <dd>{activeVaccination.appliedBy.fullName}</dd>
                      </div>
                    </div>
                    <div className="vaccination-detail__row">
                      <span className="vaccination-detail__row-icon" aria-hidden="true"><CalendarIcon size={15} /></span>
                      <div className="vaccination-detail__row-copy">
                        <dt>Fecha de registro</dt>
                        <dd className="vm-table__num">{formatRegisteredAt(activeVaccination.registeredAt)}</dd>
                      </div>
                    </div>
                    <div className="vaccination-detail__row">
                      <span className="vaccination-detail__row-icon" aria-hidden="true">
                        {isVoided ? <InfoIcon size={15} /> : <CheckIcon size={15} />}
                      </span>
                      <div className="vaccination-detail__row-copy">
                        <dt>Estado</dt>
                        <dd>{isVoided ? 'Anulada' : 'Vigente'}</dd>
                      </div>
                    </div>
                  </dl>
                </div>

                {activeVaccination.observations && (
                  <div className="vaccination-detail__obs">
                    <h5 className="vaccination-detail__section-title">Observaciones</h5>
                    <p>{activeVaccination.observations}</p>
                  </div>
                )}
              </section>
            )}

            {panelTab === 'history' && (
              <VaccinationHistory
                state={historyState}
                changes={changes}
              />
            )}
          </>
        )}
      </SidePanel>
    </div>
  );
}
