import { useEffect, useMemo, useState } from 'react';
import { useToast } from '../../../common/components/toast-context';
import {
  ConfirmDialog,
  EmptyState,
  PageHeader,
  SearchInput,
  SegmentedTabs,
  StatusTag,
} from '../../../common/ui';
import { useAuth } from '../../auth/auth-context';
import { breedApi } from '../../pets/services/breed.service';
import { speciesApi } from '../../pets/services/species.service';
import type {
  Breed,
  RegisterBreedDraft,
  RegisterSpeciesDraft,
  Species,
  SpeciesOption,
} from '../../pets/types';
import {
  formatCatalogDate,
  getCatalogInitials,
  getCatalogTone,
  pluralize,
} from '../catalog-tone';
import '../catalogs.css';
import { BreedDetailPanel } from '../components/breed-detail-panel';
import { BreedFormDialog } from '../components/breed-form-dialog';
import { SpeciesDetailPanel } from '../components/species-detail-panel';
import { SpeciesFormDialog } from '../components/species-form-dialog';
import { SpeciesIcon } from '../components/species-icon';

type TabKey = 'species' | 'breeds';
type StatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';

type ConfirmTarget =
  | { kind: 'species'; item: Species }
  | { kind: 'breed'; item: Breed };

const PAGE_SIZE = 10;

export function SpeciesBreedsPage() {
  const { hasPermission } = useAuth();
  const { showToast } = useToast();

  const canReadSpecies = hasPermission('species:read');
  const canCreateSpecies = hasPermission('species:create');
  const canUpdateSpecies = hasPermission('species:update');
  const canChangeSpeciesStatus = hasPermission('species:change-status');

  const canReadBreeds = hasPermission('breeds:read');
  const canCreateBreed = hasPermission('breeds:create');
  const canUpdateBreed = hasPermission('breeds:update');
  const canChangeBreedStatus = hasPermission('breeds:change-status');

  const availableTabs: TabKey[] = useMemo(() => {
    const tabs: TabKey[] = [];
    if (canReadSpecies) tabs.push('species');
    if (canReadBreeds) tabs.push('breeds');
    return tabs;
  }, [canReadSpecies, canReadBreeds]);

  const [activeTab, setActiveTab] = useState<TabKey>(() => (canReadSpecies ? 'species' : 'breeds'));
  const currentTab: TabKey = availableTabs.includes(activeTab)
    ? activeTab
    : (availableTabs[0] ?? 'species');

  const [speciesList, setSpeciesList] = useState<Species[]>([]);
  const [activeSpeciesOptions, setActiveSpeciesOptions] = useState<SpeciesOption[]>([]);
  const [breedsList, setBreedsList] = useState<Breed[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [speciesFilter, setSpeciesFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [page, setPage] = useState(1);

  const [selectedSpeciesId, setSelectedSpeciesId] = useState<string | null>(null);
  const [selectedBreedId, setSelectedBreedId] = useState<string | null>(null);

  const [speciesDialog, setSpeciesDialog] = useState<{ open: boolean; editing: Species | null }>({
    open: false,
    editing: null,
  });
  const [breedDialog, setBreedDialog] = useState<{
    open: boolean;
    editing: Breed | null;
    defaultSpeciesId?: string;
  }>({ open: false, editing: null });
  const [submittingForm, setSubmittingForm] = useState(false);

  const [confirmTarget, setConfirmTarget] = useState<ConfirmTarget | null>(null);
  const [togglingStatus, setTogglingStatus] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      canReadSpecies ? speciesApi.listSpecies() : Promise.resolve([] as Species[]),
      canReadBreeds ? breedApi.listBreeds() : Promise.resolve([] as Breed[]),
      canReadBreeds && !canReadSpecies
        ? speciesApi.listActiveSpecies().catch(() => [] as SpeciesOption[])
        : Promise.resolve([] as SpeciesOption[]),
    ])
      .then(([loadedSpecies, loadedBreeds, loadedActiveSpecies]) => {
        if (cancelled) return;
        setSpeciesList(loadedSpecies);
        setBreedsList(loadedBreeds);
        setActiveSpeciesOptions(
          canReadSpecies
            ? loadedSpecies.filter((sp) => sp.isActive).map(({ id, name }) => ({ id, name }))
            : loadedActiveSpecies,
        );
        setError(null);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setError(cause instanceof Error ? cause.message : 'No se pudieron cargar los catálogos.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [canReadSpecies, canReadBreeds]);

  const switchTab = (next: TabKey) => {
    setActiveTab(next);
    setSearch('');
    setSpeciesFilter('ALL');
    setStatusFilter('ALL');
    setPage(1);
    setSelectedSpeciesId(null);
    setSelectedBreedId(null);
  };

  const speciesNameMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const sp of speciesList) map.set(sp.id, sp.name);
    for (const sp of activeSpeciesOptions) {
      if (!map.has(sp.id)) map.set(sp.id, sp.name);
    }
    for (const br of breedsList) {
      if (br.species && !map.has(br.speciesId)) map.set(br.speciesId, br.species.name);
    }
    return map;
  }, [speciesList, activeSpeciesOptions, breedsList]);

  const breedsBySpecies = useMemo(() => {
    const grouped: Record<string, Breed[]> = {};
    for (const breed of breedsList) {
      if (!grouped[breed.speciesId]) grouped[breed.speciesId] = [];
      grouped[breed.speciesId].push(breed);
    }
    return grouped;
  }, [breedsList]);

  const speciesFilterOptions = useMemo(() => {
    if (speciesList.length > 0) return speciesList.map(({ id, name }) => ({ id, name }));
    return Array.from(speciesNameMap.entries())
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }, [speciesList, speciesNameMap]);

  const filteredSpecies = useMemo(() => {
    const q = search.trim().toLowerCase();
    return speciesList.filter((sp) => {
      if (statusFilter === 'ACTIVE' && !sp.isActive) return false;
      if (statusFilter === 'INACTIVE' && sp.isActive) return false;
      if (q && !sp.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [speciesList, search, statusFilter]);

  const filteredBreeds = useMemo(() => {
    const q = search.trim().toLowerCase();
    return breedsList.filter((br) => {
      if (statusFilter === 'ACTIVE' && !br.isActive) return false;
      if (statusFilter === 'INACTIVE' && br.isActive) return false;
      if (speciesFilter !== 'ALL' && br.speciesId !== speciesFilter) return false;
      if (q && !br.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [breedsList, search, speciesFilter, statusFilter]);

  const activeItemsTotal = currentTab === 'species' ? speciesList : breedsList;
  const activeFiltered = currentTab === 'species' ? filteredSpecies : filteredBreeds;
  const totalPages = Math.max(1, Math.ceil(activeFiltered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);

  const pagedSpecies = filteredSpecies.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const pagedBreeds = filteredBreeds.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const statusTabs = useMemo(() => {
    const total = activeItemsTotal.length;
    const active = activeItemsTotal.filter((item) => item.isActive).length;
    return [
      { value: 'ALL' as const, label: `Todos · ${total}` },
      { value: 'ACTIVE' as const, label: `Activos · ${active}` },
      { value: 'INACTIVE' as const, label: `Inactivos · ${total - active}` },
    ];
  }, [activeItemsTotal]);

  const selectedSpecies = useMemo(
    () => (selectedSpeciesId ? speciesList.find((sp) => sp.id === selectedSpeciesId) ?? null : null),
    [speciesList, selectedSpeciesId],
  );

  const selectedBreed = useMemo(
    () => (selectedBreedId ? breedsList.find((br) => br.id === selectedBreedId) ?? null : null),
    [breedsList, selectedBreedId],
  );

  const handleSaveSpecies = async (draft: RegisterSpeciesDraft) => {
    setSubmittingForm(true);
    try {
      if (speciesDialog.editing) {
        const updated = await speciesApi.updateSpecies(speciesDialog.editing.id, draft);
        setSpeciesList((current) =>
          current
            .map((sp) => (sp.id === updated.id ? updated : sp))
            .sort((a, b) => a.name.localeCompare(b.name, 'es')),
        );
        setActiveSpeciesOptions((current) =>
          updated.isActive
            ? current.map((sp) => (sp.id === updated.id ? { id: updated.id, name: updated.name } : sp))
            : current,
        );
        showToast('Especie actualizada exitosamente', 'success');
      } else {
        const created = await speciesApi.registerSpecies(draft);
        setSpeciesList((current) =>
          [...current, created].sort((a, b) => a.name.localeCompare(b.name, 'es')),
        );
        if (created.isActive) {
          setActiveSpeciesOptions((current) =>
            [...current, { id: created.id, name: created.name }].sort((a, b) =>
              a.name.localeCompare(b.name, 'es'),
            ),
          );
        }
        showToast('Especie registrada exitosamente', 'success');
      }
      setSpeciesDialog({ open: false, editing: null });
    } finally {
      setSubmittingForm(false);
    }
  };

  const handleSaveBreed = async (draft: RegisterBreedDraft) => {
    setSubmittingForm(true);
    try {
      if (breedDialog.editing) {
        const updated = await breedApi.updateBreed(breedDialog.editing.id, draft);
        setBreedsList((current) =>
          current
            .map((br) => (br.id === updated.id ? updated : br))
            .sort((a, b) => a.name.localeCompare(b.name, 'es')),
        );
        showToast('Raza actualizada exitosamente', 'success');
      } else {
        const created = await breedApi.registerBreed(draft);
        setBreedsList((current) =>
          [...current, created].sort((a, b) => a.name.localeCompare(b.name, 'es')),
        );
        showToast('Raza registrada exitosamente', 'success');
      }
      setBreedDialog({ open: false, editing: null });
    } finally {
      setSubmittingForm(false);
    }
  };

  const handleConfirmToggle = async () => {
    if (!confirmTarget) return;
    setTogglingStatus(true);
    try {
      if (confirmTarget.kind === 'species') {
        const nextActive = !confirmTarget.item.isActive;
        const updated = await speciesApi.changeStatus(confirmTarget.item.id, nextActive);
        setSpeciesList((current) =>
          current.map((sp) => (sp.id === updated.id ? updated : sp)),
        );
        setActiveSpeciesOptions((current) => {
          const without = current.filter((sp) => sp.id !== updated.id);
          return updated.isActive
            ? [...without, { id: updated.id, name: updated.name }].sort((a, b) =>
                a.name.localeCompare(b.name, 'es'),
              )
            : without;
        });
        showToast(
          nextActive ? 'Especie activada correctamente' : 'Especie inactivada correctamente',
          'success',
        );
      } else {
        const nextActive = !confirmTarget.item.isActive;
        const result = nextActive
          ? await breedApi.activateBreed(confirmTarget.item.id)
          : await breedApi.inactivateBreed(confirmTarget.item.id);
        setBreedsList((current) =>
          current.map((br) =>
            br.id === confirmTarget.item.id
              ? { ...br, isActive: result.isActive, updatedAt: result.updatedAt ?? br.updatedAt }
              : br,
          ),
        );
        showToast(
          nextActive ? 'Raza activada correctamente' : 'Raza inactivada correctamente',
          'success',
        );
      }
      setConfirmTarget(null);
    } catch (cause) {
      showToast(
        cause instanceof Error ? cause.message : 'No se pudo actualizar el estado.',
        'error',
      );
      setConfirmTarget(null);
    } finally {
      setTogglingStatus(false);
    }
  };

  const canCreateCurrent = currentTab === 'species' ? canCreateSpecies : canCreateBreed;
  const primaryLabel = currentTab === 'species' ? 'Nueva especie' : 'Nueva raza';
  const searchLabel = currentTab === 'species' ? 'Buscar especie' : 'Buscar raza';
  const footerUnitOne = currentTab === 'species' ? 'especie' : 'raza';
  const footerUnitMany = currentTab === 'species' ? 'especies' : 'razas';
  const footerLabel =
    activeFiltered.length === activeItemsTotal.length
      ? pluralize(activeItemsTotal.length, footerUnitOne, footerUnitMany)
      : `${activeFiltered.length} de ${pluralize(activeItemsTotal.length, footerUnitOne, footerUnitMany)}`;

  return (
    <section className="cat-page vm-scope">
      <PageHeader
        breadcrumb="Catálogos / Especies y razas"
        title="Especies y razas"
        description="Especies y razas que se eligen al registrar pacientes."
        actions={
          canCreateCurrent ? (
            <button
              type="button"
              className="vm-btn vm-btn--primary"
              onClick={() => {
                if (currentTab === 'species') {
                  setSpeciesDialog({ open: true, editing: null });
                } else {
                  setBreedDialog({ open: true, editing: null });
                }
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
              {primaryLabel}
            </button>
          ) : undefined
        }
      />

      {error && (
        <div className="vm-banner vm-banner--danger" role="alert">
          {error}
        </div>
      )}

      <div className="vm-card">
        <div role="tablist" aria-label="Catálogo" className="cat-tabs">
          {canReadSpecies && (
            <button
              type="button"
              role="tab"
              aria-selected={currentTab === 'species'}
              className={`cat-tab${currentTab === 'species' ? ' cat-tab--active' : ''}`}
              onClick={() => switchTab('species')}
            >
              <span className="cat-tab__icon" style={{ background: '#FFEDE3', color: '#B4552A' }}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 4.5l3.6 3.8h6.8L19 4.5v7.8c0 4.4-3.1 7.8-7 7.8s-7-3.4-7-7.8z" />
                  <path d="M9.5 12.6h.01M14.5 12.6h.01" />
                </svg>
              </span>
              Especies
              <span className="cat-tab__count">{speciesList.length}</span>
            </button>
          )}
          {canReadBreeds && (
            <button
              type="button"
              role="tab"
              aria-selected={currentTab === 'breeds'}
              className={`cat-tab${currentTab === 'breeds' ? ' cat-tab--active' : ''}`}
              onClick={() => switchTab('breeds')}
            >
              <span className="cat-tab__icon" style={{ background: '#E6F1FF', color: '#2F5FD0' }}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M3.5 12.2V4.5a1 1 0 0 1 1-1h7.7l8.3 8.3a1 1 0 0 1 0 1.4l-7.3 7.3a1 1 0 0 1-1.4 0z" />
                  <circle cx="8" cy="8" r="1.4" />
                </svg>
              </span>
              Razas
              <span className="cat-tab__count">{breedsList.length}</span>
            </button>
          )}
        </div>

        <div className="cat-toolbar">
          <div className="cat-toolbar__filters">
            <SearchInput
              label={searchLabel}
              placeholder={searchLabel}
              value={search}
              onChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
            />
            {currentTab === 'breeds' && (
              <select
                className="cat-filter-select"
                aria-label="Filtrar por especie"
                value={speciesFilter}
                onChange={(event) => {
                  setSpeciesFilter(event.target.value);
                  setPage(1);
                }}
              >
                <option value="ALL">Todas las especies</option>
                {speciesFilterOptions.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.name}
                  </option>
                ))}
              </select>
            )}
          </div>
          <SegmentedTabs
            ariaLabel="Filtrar por estado"
            options={statusTabs}
            value={statusFilter}
            onChange={(value) => {
              setStatusFilter(value);
              setPage(1);
            }}
          />
        </div>

        <div className="vm-table-wrap">
          {loading ? (
            <div style={{ padding: 36, textAlign: 'center', color: '#5F6B7A', fontSize: 13 }}>
              Cargando catálogo…
            </div>
          ) : currentTab === 'species' ? (
            pagedSpecies.length > 0 ? (
              <table className="vm-table" aria-label="Especies" style={{ minWidth: 720 }}>
                <thead>
                  <tr>
                    <th scope="col" style={{ width: '28%' }}>Especie</th>
                    <th scope="col">Descripción</th>
                    <th scope="col" style={{ width: '14%' }}>Actualizada</th>
                    <th scope="col" style={{ width: '11%' }}>Estado</th>
                    <th scope="col" style={{ width: '9%', textAlign: 'right' }}>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedSpecies.map((sp) => {
                    const [bg, fg] = getCatalogTone(sp.name, sp.isActive);
                    const breedCount = (breedsBySpecies[sp.id] ?? []).length;
                    return (
                      <tr key={sp.id} onClick={() => setSelectedSpeciesId(sp.id)}>
                        <th scope="row">
                          <div className="cat-cell">
                            <span className="cat-av" style={{ background: bg, color: fg }}>
                              <SpeciesIcon name={sp.name} size={18} />
                            </span>
                            <span className="cat-txt">
                              <span className={`cat-nm${sp.isActive ? '' : ' cat-nm--muted'}`}>
                                {sp.name}
                              </span>
                              <span className="cat-sub">
                                {pluralize(breedCount, 'raza', 'razas')}
                              </span>
                            </span>
                          </div>
                        </th>
                        <td>
                          <span className="cat-clamp">{sp.description || 'Sin descripción'}</span>
                        </td>
                        <td className="cat-num">{formatCatalogDate(sp.updatedAt)}</td>
                        <td>
                          <StatusTag tone={sp.isActive ? 'success' : 'warning'}>
                            {sp.isActive ? 'Activo' : 'Inactivo'}
                          </StatusTag>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <button
                            type="button"
                            className="vm-btn vm-btn--secondary vm-btn--sm"
                            aria-label={`Ver ${sp.name}`}
                            onClick={(event) => {
                              event.stopPropagation();
                              setSelectedSpeciesId(sp.id);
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
                title="No se encontraron especies con el criterio ingresado"
                action={(
                  <button
                    type="button"
                    className="vm-btn vm-btn--secondary"
                    onClick={() => {
                      setSearch('');
                      setStatusFilter('ALL');
                      setPage(1);
                    }}
                  >
                    Limpiar filtros
                  </button>
                )}
              />
            )
          ) : pagedBreeds.length > 0 ? (
            <table className="vm-table" aria-label="Razas" style={{ minWidth: 760 }}>
              <thead>
                <tr>
                  <th scope="col" style={{ width: '26%' }}>Raza</th>
                  <th scope="col" style={{ width: '15%' }}>Especie</th>
                  <th scope="col">Descripción</th>
                  <th scope="col" style={{ width: '13%' }}>Actualizada</th>
                  <th scope="col" style={{ width: '11%' }}>Estado</th>
                  <th scope="col" style={{ width: '9%', textAlign: 'right' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {pagedBreeds.map((br) => {
                  const [bg, fg] = getCatalogTone(br.name, br.isActive);
                  const speciesLabel = br.species?.name ?? speciesNameMap.get(br.speciesId) ?? '—';
                  return (
                    <tr key={br.id} onClick={() => setSelectedBreedId(br.id)}>
                      <th scope="row">
                        <div className="cat-cell">
                          <span className="cat-av" style={{ background: bg, color: fg }}>
                            {getCatalogInitials(br.name)}
                          </span>
                          <span className={`cat-nm${br.isActive ? '' : ' cat-nm--muted'}`}>
                            {br.name}
                          </span>
                        </div>
                      </th>
                      <td>
                        <span className="cat-chip">{speciesLabel}</span>
                      </td>
                      <td>
                        <span className="cat-clamp">{br.description || 'Sin descripción'}</span>
                      </td>
                      <td className="cat-num">{formatCatalogDate(br.updatedAt)}</td>
                      <td>
                        <StatusTag tone={br.isActive ? 'success' : 'warning'}>
                          {br.isActive ? 'Activo' : 'Inactivo'}
                        </StatusTag>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="vm-btn vm-btn--secondary vm-btn--sm"
                          aria-label={`Ver ${br.name}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            setSelectedBreedId(br.id);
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
              title="No se encontraron razas con el criterio ingresado"
              action={(
                <button
                  type="button"
                  className="vm-btn vm-btn--secondary"
                  onClick={() => {
                    setSearch('');
                    setSpeciesFilter('ALL');
                    setStatusFilter('ALL');
                    setPage(1);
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
            <button
              type="button"
              className="vm-btn vm-btn--secondary vm-btn--sm"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Anterior
            </button>
            <span>
              Página {safePage} de {totalPages}
            </span>
            <button
              type="button"
              className="vm-btn vm-btn--secondary vm-btn--sm"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Siguiente
            </button>
          </div>
        </div>
      </div>

      {/* Panel de detalle de especie */}
      <SpeciesDetailPanel
        species={selectedSpecies}
        breeds={selectedSpecies ? (breedsBySpecies[selectedSpecies.id] ?? []) : []}
        onClose={() => setSelectedSpeciesId(null)}
        canUpdate={canUpdateSpecies}
        canChangeStatus={canChangeSpeciesStatus}
        canCreateBreed={canCreateBreed}
        onEdit={(sp) => setSpeciesDialog({ open: true, editing: sp })}
        onRequestToggle={(sp) => setConfirmTarget({ kind: 'species', item: sp })}
        onAddBreed={(sp) => {
          setBreedDialog({ open: true, editing: null, defaultSpeciesId: sp.id });
        }}
      />

      {/* Panel de detalle de raza */}
      <BreedDetailPanel
        breed={selectedBreed}
        speciesName={
          selectedBreed
            ? (selectedBreed.species?.name ?? speciesNameMap.get(selectedBreed.speciesId) ?? '')
            : ''
        }
        onClose={() => setSelectedBreedId(null)}
        canUpdate={canUpdateBreed}
        canChangeStatus={canChangeBreedStatus}
        onEdit={(br) => setBreedDialog({ open: true, editing: br })}
        onRequestToggle={(br) => setConfirmTarget({ kind: 'breed', item: br })}
      />

      {/* Diálogo de alta / edición de especie */}
      <SpeciesFormDialog
        open={speciesDialog.open}
        editing={speciesDialog.editing}
        submitting={submittingForm}
        onClose={() => setSpeciesDialog({ open: false, editing: null })}
        onSubmit={handleSaveSpecies}
      />

      {/* Diálogo de alta / edición de raza */}
      <BreedFormDialog
        open={breedDialog.open}
        editing={breedDialog.editing}
        defaultSpeciesId={breedDialog.defaultSpeciesId}
        activeSpecies={activeSpeciesOptions}
        submitting={submittingForm}
        onClose={() => setBreedDialog({ open: false, editing: null })}
        onSubmit={handleSaveBreed}
      />

      {/* Confirmación de Inactivar / Activar */}
      {confirmTarget && (
        <ConfirmDialog
          open
          title={
            confirmTarget.kind === 'species'
              ? `${confirmTarget.item.isActive ? '¿Inactivar' : '¿Activar'} la especie «${confirmTarget.item.name}»?`
              : `${confirmTarget.item.isActive ? '¿Inactivar' : '¿Activar'} la raza «${confirmTarget.item.name}»?`
          }
          tone={confirmTarget.item.isActive ? 'danger' : 'primary'}
          confirmLabel={confirmTarget.item.isActive ? 'Sí, inactivar' : 'Sí, activar'}
          submitting={togglingStatus}
          onConfirm={() => void handleConfirmToggle()}
          onCancel={() => setConfirmTarget(null)}
        >
          <p>
            {confirmTarget.kind === 'species'
              ? confirmTarget.item.isActive
                ? 'No se podrá elegir al registrar nuevas razas ni pacientes. Sus razas y pacientes registrados se conservan.'
                : 'Volverá a estar disponible al registrar nuevas razas y pacientes.'
              : confirmTarget.item.isActive
                ? 'No se podrá elegir al registrar nuevos pacientes. Los pacientes existentes conservan esta raza.'
                : 'Volverá a estar disponible al registrar nuevos pacientes.'}
          </p>
        </ConfirmDialog>
      )}
    </section>
  );
}
