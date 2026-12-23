import { useEffect, useMemo, useState } from 'react';
import { useToast } from '../../../common/components/toast-context';
import {
  ConfirmDialog,
  EmptyState,
  PageHeader,
  SearchInput,
  SegmentedTabs,
  SidePanel,
  StatusTag,
} from '../../../common/ui';
import { useAuth } from '../../auth/auth-context';
import { formatMoney, getCatalogInitials, getCatalogTone, pluralize } from '../catalog-tone';
import '../catalogs.css';
import { ProcedureFormDialog } from '../components/procedure-form-dialog';
import { ProcedureTypesPanel } from '../components/procedure-types-panel';
import { procedureTypesApi, type ProcedureType } from '../procedure-types.service';
import {
  proceduresApi,
  type AgendaServiceOption,
  type ClinicalProcedure,
  type RegisterClinicalProcedureDraft,
} from '../procedures.service';

type StatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';

type ConfirmTarget =
  | { kind: 'procedure'; item: ClinicalProcedure }
  | { kind: 'type'; item: ProcedureType };

export function ProceduresPage() {
  const { hasPermission } = useAuth();
  const { showToast } = useToast();

  const canCreateProcedure = hasPermission('procedures:create');
  const canDeactivateProcedure = hasPermission('procedures:deactivate');
  const canReadTypes = hasPermission('procedure-types:read');
  const canCreateType = hasPermission('procedure-types:create');
  const canToggleTypeStatus = hasPermission('procedure-types:inactivate');

  const [procedures, setProcedures] = useState<ClinicalProcedure[]>([]);
  const [types, setTypes] = useState<ProcedureType[]>([]);
  const [agendaServices, setAgendaServices] = useState<AgendaServiceOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [typesPanelOpen, setTypesPanelOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [savingProcedure, setSavingProcedure] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState<ConfirmTarget | null>(null);
  const [togglingStatus, setTogglingStatus] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      proceduresApi.list(),
      proceduresApi.listAgendaServices().catch(() => [] as AgendaServiceOption[]),
      canReadTypes
        ? procedureTypesApi.list().catch(() => [] as ProcedureType[])
        : procedureTypesApi
            .listActive()
            .then((active) =>
              active.map((item) => ({
                ...item,
                description: null,
                isActive: true,
                createdAt: '',
                updatedAt: '',
              })),
            )
            .catch(() => [] as ProcedureType[]),
    ])
      .then(([procList, serviceList, typeList]) => {
        if (cancelled) return;
        setProcedures(procList);
        setAgendaServices(serviceList);
        setTypes(typeList);
        setError(null);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setError(cause instanceof Error ? cause.message : 'No se pudieron cargar los procedimientos.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [canReadTypes]);

  const procedureCountByType = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const proc of procedures) {
      counts[proc.procedureTypeId] = (counts[proc.procedureTypeId] ?? 0) + 1;
    }
    return counts;
  }, [procedures]);

  const filterTypes = useMemo(() => {
    if (types.length > 0) return types;
    const seen = new Map<string, string>();
    for (const proc of procedures) {
      seen.set(proc.procedureType.id, proc.procedureType.name);
    }
    return Array.from(seen.entries()).map(([id, name]) => ({ id, name }));
  }, [types, procedures]);

  const filteredProcedures = useMemo(() => {
    const q = search.trim().toLowerCase();
    return procedures.filter((proc) => {
      if (statusFilter === 'ACTIVE' && !proc.isActive) return false;
      if (statusFilter === 'INACTIVE' && proc.isActive) return false;
      if (typeFilter !== 'ALL' && proc.procedureTypeId !== typeFilter) return false;
      if (q && !proc.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [procedures, search, typeFilter, statusFilter]);

  const selectedProcedure = useMemo(
    () => (selectedId ? procedures.find((proc) => proc.id === selectedId) ?? null : null),
    [procedures, selectedId],
  );

  const activeCount = useMemo(() => procedures.filter((p) => p.isActive).length, [procedures]);
  const inactiveCount = procedures.length - activeCount;

  const statusTabs = useMemo(
    () => [
      { value: 'ALL' as const, label: `Todos · ${procedures.length}` },
      { value: 'ACTIVE' as const, label: `Activos · ${activeCount}` },
      { value: 'INACTIVE' as const, label: `Inactivos · ${inactiveCount}` },
    ],
    [procedures.length, activeCount, inactiveCount],
  );

  const handleCreateType = async (draft: { name: string; description?: string }) => {
    const created = await procedureTypesApi.register(draft);
    setTypes((current) => [...current, created].sort((a, b) => a.name.localeCompare(b.name, 'es')));
    showToast('Tipo de procedimiento registrado exitosamente', 'success');
    return created;
  };

  const handleRegisterProcedure = async (draft: RegisterClinicalProcedureDraft) => {
    setSavingProcedure(true);
    try {
      const created = await proceduresApi.register(draft);
      setProcedures((current) => [...current, created].sort((a, b) => a.name.localeCompare(b.name, 'es')));
      setFormOpen(false);
      showToast('Procedimiento registrado exitosamente', 'success');
    } finally {
      setSavingProcedure(false);
    }
  };

  const handleConfirmToggle = async () => {
    if (!confirmTarget) return;
    setTogglingStatus(true);
    try {
      if (confirmTarget.kind === 'procedure') {
        const nextActive = !confirmTarget.item.isActive;
        const updated = await proceduresApi.changeStatus(confirmTarget.item.id, nextActive);
        setProcedures((current) =>
          current.map((proc) => (proc.id === updated.id ? updated : proc)),
        );
        showToast(
          nextActive ? 'Procedimiento activado correctamente' : 'Procedimiento inactivado correctamente',
          'success',
        );
      } else {
        const nextActive = !confirmTarget.item.isActive;
        const updated = await procedureTypesApi.changeStatus(confirmTarget.item.id, nextActive);
        setTypes((current) =>
          current.map((item) => (item.id === updated.id ? updated : item)),
        );
        showToast(
          nextActive
            ? 'Tipo de procedimiento activado correctamente'
            : 'Tipo de procedimiento inactivado correctamente',
          'success',
        );
      }
      setConfirmTarget(null);
    } catch (cause) {
      showToast(
        cause instanceof Error ? cause.message : 'No se pudo cambiar el estado.',
        'error',
      );
      setConfirmTarget(null);
    } finally {
      setTogglingStatus(false);
    }
  };

  const footerLabel =
    filteredProcedures.length === procedures.length
      ? pluralize(procedures.length, 'procedimiento', 'procedimientos')
      : `${filteredProcedures.length} de ${pluralize(procedures.length, 'procedimiento', 'procedimientos')}`;

  return (
    <section className="cat-page vm-scope">
      <PageHeader
        breadcrumb="Catálogos / Procedimientos"
        title="Procedimientos clínicos"
        description="Lo que se realiza a los pacientes, con su precio base, sus insumos y el servicio de agenda al que pertenece."
        actions={(
          <div className="cat-header-actions">
            {canReadTypes && (
              <button
                type="button"
                className="vm-btn vm-btn--secondary"
                onClick={() => {
                  setSelectedId(null);
                  setTypesPanelOpen(true);
                }}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 3 3 7.5l9 4.5 9-4.5z" />
                  <path d="m3 12 9 4.5 9-4.5M3 16.5 12 21l9-4.5" />
                </svg>
                Tipos
                <span className="cat-pill-purple">{types.length}</span>
              </button>
            )}
            {canCreateProcedure && (
              <button
                type="button"
                className="vm-btn vm-btn--primary"
                onClick={() => {
                  setSelectedId(null);
                  setTypesPanelOpen(false);
                  setFormOpen(true);
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                Nuevo procedimiento
              </button>
            )}
          </div>
        )}
      />

      {error && (
        <div className="vm-banner vm-banner--danger" role="alert">
          {error}
        </div>
      )}

      <div className="vm-card">
        <div className="cat-toolbar">
          <div className="cat-toolbar__filters">
            <SearchInput
              label="Buscar procedimiento"
              placeholder="Buscar procedimiento"
              value={search}
              onChange={setSearch}
            />
            <select
              className="cat-filter-select"
              aria-label="Filtrar por tipo"
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
            >
              <option value="ALL">Todos los tipos</option>
              {filterTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </select>
          </div>
          <SegmentedTabs
            ariaLabel="Filtrar por estado"
            options={statusTabs}
            value={statusFilter}
            onChange={setStatusFilter}
          />
        </div>

        <div className="vm-table-wrap">
          {loading ? (
            <div style={{ padding: 36, textAlign: 'center', color: '#5F6B7A', fontSize: 13 }}>
              Cargando procedimientos…
            </div>
          ) : filteredProcedures.length > 0 ? (
            <table className="vm-table" aria-label="Procedimientos clínicos" style={{ minWidth: 960 }}>
              <thead>
                <tr>
                  <th scope="col" style={{ width: '27%' }}>Procedimiento</th>
                  <th scope="col" style={{ width: '19%' }}>Se agenda como</th>
                  <th scope="col" style={{ width: '11%', textAlign: 'right' }}>Precio base</th>
                  <th scope="col" style={{ width: '14%' }}>Hospitalización</th>
                  <th scope="col" style={{ width: '8%' }}>Insumos</th>
                  <th scope="col" style={{ width: '11%' }}>Estado</th>
                  <th scope="col" style={{ width: '8%', textAlign: 'right' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredProcedures.map((proc) => {
                  const [bg, fg] = getCatalogTone(proc.procedureType.name, proc.isActive);
                  return (
                    <tr key={proc.id} onClick={() => setSelectedId(proc.id)}>
                      <th scope="row">
                        <div className="cat-cell">
                          <span className="cat-sq" style={{ background: bg, color: fg }}>
                            {getCatalogInitials(proc.procedureType.name)}
                          </span>
                          <span className="cat-txt">
                            <span className={`cat-nm${proc.isActive ? '' : ' cat-nm--muted'}`}>
                              {proc.name}
                            </span>
                            <span className="cat-sub">{proc.procedureType.name}</span>
                          </span>
                        </div>
                      </th>
                      <td>
                        <span className={`cat-svc-cell${proc.servicio ? '' : ' cat-svc-cell--none'}`}>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                            <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
                            <path d="M3.5 10h17M8 3v4M16 3v4" />
                          </svg>
                          {proc.servicio ? proc.servicio.nombre : 'Solo en atención'}
                        </span>
                      </td>
                      <td className="cat-price-cell">{formatMoney(proc.basePrice)}</td>
                      <td>
                        <span className={proc.requiresHospitalization ? 'cat-pill-hosp' : 'cat-pill-no-hosp'}>
                          {proc.requiresHospitalization ? 'Requiere' : 'No requiere'}
                        </span>
                      </td>
                      <td className="cat-num">{proc.supplies.length > 0 ? proc.supplies.length : '—'}</td>
                      <td>
                        <StatusTag tone={proc.isActive ? 'success' : 'warning'}>
                          {proc.isActive ? 'Activo' : 'Inactivo'}
                        </StatusTag>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="vm-btn vm-btn--secondary vm-btn--sm"
                          aria-label={`Ver ${proc.name}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            setSelectedId(proc.id);
                          }}
                        >
                          Ver
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <EmptyState
              title="No se encontraron procedimientos con el criterio ingresado"
              action={(
                <button
                  type="button"
                  className="vm-btn vm-btn--secondary"
                  onClick={() => {
                    setSearch('');
                    setTypeFilter('ALL');
                    setStatusFilter('ALL');
                  }}
                >
                  Limpiar filtros
                </button>
              )}
            />
          )}
        </div>

        <div className="cat-table-footer">
          <span>{footerLabel}</span>
          <div className="cat-pagination">
            <button type="button" className="vm-btn vm-btn--secondary vm-btn--sm" disabled>
              Anterior
            </button>
            <span>Página 1 de 1</span>
            <button type="button" className="vm-btn vm-btn--secondary vm-btn--sm" disabled>
              Siguiente
            </button>
          </div>
        </div>
      </div>

      {/* Panel de detalle del procedimiento */}
      {selectedProcedure && (() => {
        const [bg, fg] = getCatalogTone(selectedProcedure.procedureType.name, selectedProcedure.isActive);
        const svc = selectedProcedure.servicio;
        return (
          <SidePanel
            open
            onClose={() => setSelectedId(null)}
            ariaLabel="Detalle del procedimiento"
            header={(
              <div className="cat-panel-head">
                <span className="cat-panel-head__icon" style={{ background: bg, color: fg }}>
                  {getCatalogInitials(selectedProcedure.procedureType.name)}
                </span>
                <div className="cat-panel-head__copy">
                  <span className="cat-panel-head__eyebrow">{selectedProcedure.procedureType.name}</span>
                  <h2 className="cat-panel-head__title">{selectedProcedure.name}</h2>
                  <div style={{ alignSelf: 'flex-start' }}>
                    <StatusTag tone={selectedProcedure.isActive ? 'success' : 'warning'}>
                      {selectedProcedure.isActive ? 'Activo' : 'Inactivo'}
                    </StatusTag>
                  </div>
                </div>
              </div>
            )}
            footer={
              canDeactivateProcedure ? (
                <div className="cat-panel-footer">
                  <span />
                  <button
                    type="button"
                    className={selectedProcedure.isActive ? 'vm-btn vm-btn--danger' : 'vm-btn vm-btn--primary'}
                    onClick={() => setConfirmTarget({ kind: 'procedure', item: selectedProcedure })}
                  >
                    {selectedProcedure.isActive ? 'Inactivar' : 'Activar'}
                  </button>
                </div>
              ) : undefined
            }
          >
            {!selectedProcedure.isActive && (
              <div className="cat-note">
                Procedimiento inactivo: no se puede elegir en nuevas programaciones ni cobros. Las atenciones y facturas anteriores lo conservan.
              </div>
            )}

            <div className="cat-metrics-grid">
              <div className="cat-metric-tile">
                <span className="cat-sub">Precio base</span>
                <div className="cat-metric-tile__price">{formatMoney(selectedProcedure.basePrice)}</div>
              </div>
              <div className="cat-metric-tile">
                <span className="cat-sub">Hospitalización</span>
                <div className="cat-metric-tile__val">
                  {selectedProcedure.requiresHospitalization ? 'Requiere' : 'No requiere'}
                </div>
              </div>
            </div>

            <div className={`cat-service-card${svc ? '' : ' cat-service-card--none'}`}>
              <span className="cat-service-card__icon">
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
                  <path d="M3.5 10h17M8 3v4M16 3v4" />
                </svg>
              </span>
              <span className="cat-txt" style={{ flex: 1 }}>
                <span className="cat-sub">Se agenda como</span>
                <span className="cat-nm">{svc ? svc.nombre : 'No se agenda aparte'}</span>
                <span className="cat-sub">
                  {svc
                    ? `Al agendar una cita de «${svc.nombre}» se puede elegir este procedimiento.`
                    : 'Solo se registra dentro de una atención clínica.'}
                </span>
              </span>
              {svc && <span className="cat-pill-dur">Hasta {svc.duracionMaximaMin} min</span>}
            </div>

            <dl className="cat-dl">
              <dt>Prerrequisitos</dt>
              <dd>{selectedProcedure.prerequisites || 'Ninguno'}</dd>
              <dt>Descripción</dt>
              <dd>{selectedProcedure.description || 'Sin descripción'}</dd>
            </dl>

            <div className="cat-sect">
              <h3 className="cat-sect__title">
                Insumos indispensables
                <span className="cat-pill-blue">{selectedProcedure.supplies.length}</span>
              </h3>
              {selectedProcedure.supplies.length > 0 ? (
                selectedProcedure.supplies.map((supply) => (
                  <div key={supply.productId} className="cat-item">
                    <span className="cat-txt">
                      <span className="cat-nm">{supply.product.name}</span>
                      <span className="cat-sub">{supply.product.code}</span>
                    </span>
                    <span className="cat-pill-neutral">× {supply.quantity}</span>
                  </div>
                ))
              ) : (
                <div className="cat-item cat-item--empty">No usa insumos del inventario</div>
              )}
            </div>
          </SidePanel>
        );
      })()}

      {/* Panel lateral de Tipos de procedimiento */}
      <ProcedureTypesPanel
        open={typesPanelOpen}
        onClose={() => setTypesPanelOpen(false)}
        types={types}
        procedureCountByType={procedureCountByType}
        canCreate={canCreateType}
        canToggleStatus={canToggleTypeStatus}
        onCreateType={handleCreateType}
        onRequestToggle={(type) => setConfirmTarget({ kind: 'type', item: type })}
      />

      {/* Modal de Nuevo procedimiento */}
      <ProcedureFormDialog
        open={formOpen}
        onClose={() => setFormOpen(false)}
        types={types}
        procedureCountByType={procedureCountByType}
        agendaServices={agendaServices}
        canCreateType={canCreateType}
        onCreateType={handleCreateType}
        onSubmit={handleRegisterProcedure}
        submitting={savingProcedure}
      />

      {/* Confirmación de Inactivar / Activar */}
      {confirmTarget && (
        <ConfirmDialog
          open
          title={
            confirmTarget.kind === 'type'
              ? `${confirmTarget.item.isActive ? '¿Inactivar' : '¿Activar'} el tipo «${confirmTarget.item.name}»?`
              : `${confirmTarget.item.isActive ? '¿Inactivar' : '¿Activar'} «${confirmTarget.item.name}»?`
          }
          tone={confirmTarget.item.isActive ? 'danger' : 'primary'}
          confirmLabel={confirmTarget.item.isActive ? 'Sí, inactivar' : 'Sí, activar'}
          submitting={togglingStatus}
          onConfirm={() => void handleConfirmToggle()}
          onCancel={() => setConfirmTarget(null)}
        >
          <p>
            {confirmTarget.kind === 'type'
              ? confirmTarget.item.isActive
                ? 'No aparecerá en el formulario de nuevos procedimientos. Los procedimientos que ya lo usan y el historial clínico no cambian.'
                : 'Volverá a aparecer en el formulario de nuevos procedimientos.'
              : confirmTarget.item.isActive
                ? 'No se podrá elegir en nuevas programaciones ni cobros. Las atenciones y facturas anteriores lo conservan.'
                : 'Volverá a estar disponible en nuevas programaciones y cobros.'}
          </p>
        </ConfirmDialog>
      )}
    </section>
  );
}
