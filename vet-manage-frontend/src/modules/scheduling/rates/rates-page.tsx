import { useEffect, useMemo, useState } from 'react';
import { CatalogPagination } from '../../../common/components/catalog-pagination';
import { PlusIcon, SearchIcon } from '../../../common/components/icons';
import { useToast } from '../../../common/components/toast-context';
import { useAuth } from '../../auth/auth-context';
import { schedulingApi } from '../services/scheduling-api';
import type { Branch } from '../types';
import { ratesApi, type Rate, type RateService } from './rates-api';
import { RateFormDialog, RateHistoryDialog } from './rate-dialogs';
import { FORBIDDEN_RATE_MESSAGE, rateError, rateMoney } from './rate-display';
import './rates-page.css';

type RateDialog = { kind: 'register' } | { kind: 'edit' | 'history'; rate: Rate };

const effectiveDate = new Intl.DateTimeFormat('es-EC', { dateStyle: 'medium', timeZone: 'America/Guayaquil' });

function searchKey(value: string) {
  return value.trim().toLocaleLowerCase('es-EC').normalize('NFD').replace(/\p{Diacritic}/gu, '');
}

export function RatesPage() {
  const { hasPermission } = useAuth();
  const canRead = hasPermission('rates:read');
  const canManage = hasPermission('rates:manage');
  const { confirm } = useToast();
  const [branches, setBranches] = useState<Branch[]>([]);
  const [services, setServices] = useState<RateService[]>([]);
  const [rates, setRates] = useState<Rate[]>([]);
  const [dialog, setDialog] = useState<RateDialog | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [filterBranch, setFilterBranch] = useState('');
  const [search, setSearch] = useState('');
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [feedback, setFeedback] = useState<{ text: string; error?: boolean } | null>(null);
  const [updatingRateId, setUpdatingRateId] = useState<string | null>(null);

  useEffect(() => {
    if (!canRead) return;
    let current = true;
    void Promise.all([schedulingApi.listBranches(), ratesApi.listServices(), ratesApi.list()])
      .then(([branchItems, serviceItems, rateItems]) => {
        if (!current) return;
        setBranches(branchItems);
        setServices(serviceItems);
        setRates(rateItems);
      })
      .catch((cause: unknown) => {
        if (current) setLoadError(rateError(cause, 'No se pudo cargar el catálogo de tarifas'));
      })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [canRead, loadAttempt]);

  const tableRows = useMemo(() => {
    const ratesByPair = new Map(rates.map((rate) => [`${rate.sucursalId}:${rate.servicioId}`, rate]));
    const matchingBranches = branches.filter((branch) => !filterBranch || filterBranch === branch.id);
    const query = searchKey(search);
    const matchingServices = services.filter((service) => searchKey(service.nombre).includes(query));
    return matchingBranches.flatMap((branch) => matchingServices.flatMap((service) => {
      const rate = ratesByPair.get(`${branch.id}:${service.id}`);
      return canManage || (rate?.estado && service.estado) ? [{ branch, service, rate }] : [];
    }));
  }, [branches, services, rates, filterBranch, search, canManage]);

  const totalPages = Math.max(1, Math.ceil(tableRows.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const firstRow = (currentPage - 1) * pageSize;
  const visibleRows = tableRows.slice(firstRow, firstRow + pageSize);

  function handleSaved(saved: Rate) {
    setRates((current) => [...current.filter((rate) => rate.id !== saved.id), saved]);
    setDialog(null);
    setFeedback({ text: 'Tarifa guardada correctamente' });
  }

  async function toggleRate(rate: Rate) {
    if (updatingRateId) return;
    setUpdatingRateId(rate.id);
    try {
      if (rate.estado && !await confirm(`¿Inactivar la tarifa de ${rate.servicio.nombre} en ${rate.sucursal.nombre}?`, 'Inactivar', 'danger')) return;
      setFeedback(null);
      const updated = await ratesApi.setStatus(rate.id, !rate.estado);
      setRates((current) => current.map((item) => item.id === updated.id ? updated : item));
      setFeedback({ text: updated.estado ? 'Tarifa reactivada correctamente' : 'Tarifa inactivada correctamente' });
    } catch (cause) {
      setFeedback({ text: rateError(cause, 'No se pudo cambiar el estado'), error: true });
    } finally {
      setUpdatingRateId(null);
    }
  }

  if (!canRead) {
    return <section className="empty-page" role="alert"><h2>{FORBIDDEN_RATE_MESSAGE}</h2></section>;
  }

  return (
    <section className="scheduling-page rates-page">
      <header className="page-heading rates-page__heading">
        <div><span className="eyebrow">Agenda</span><h2>Tarifas</h2></div>
        {canManage && (
          <button type="button" className="button button--primary" disabled={loading || Boolean(loadError)} onClick={() => setDialog({ kind: 'register' })}>
            <PlusIcon size={16} /> Registrar tarifa
          </button>
        )}
      </header>

      {feedback && (
        <p className={`rate-feedback${feedback.error ? ' rate-feedback--error' : ''}`} role={feedback.error ? 'alert' : 'status'}>{feedback.text}</p>
      )}

      <div className="catalog-card rates-catalog">
        <div className="rates-filters">
          <label className="field">
            <span>Buscar servicio</span>
            <div className="rates-search">
              <SearchIcon size={17} />
              <input type="search" placeholder="Ej. Consulta general" value={search} onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }} />
            </div>
          </label>
          <label className="field">
            <span>Filtrar por sucursal</span>
            <select value={filterBranch} onChange={(event) => {
              setFilterBranch(event.target.value);
              setPage(1);
            }}>
              <option value="">Todas las sucursales</option>
              {branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.nombre}</option>)}
            </select>
          </label>
        </div>

        {loading ? (
          <p className="rates-empty" role="status">Cargando tarifas…</p>
        ) : loadError ? (
          <div className="rates-empty">
            <p role="alert">{loadError}</p>
            <button type="button" className="button button--ghost" onClick={() => {
              setLoading(true);
              setLoadError('');
              setLoadAttempt((previous) => previous + 1);
            }}>Reintentar</button>
          </div>
        ) : !visibleRows.length ? (
          <p className="rates-empty">No hay tarifas para los filtros seleccionados</p>
        ) : (
          <>
            <div className="product-table-wrap rates-table-wrap">
              <table className="product-table rates-table" role="table" aria-label="Tarifas">
                <thead><tr><th scope="col">Servicio</th><th scope="col">Sucursal</th><th scope="col">Tarifa</th><th scope="col">Estado</th><th scope="col">Vigencia desde</th>{canManage && <th className="rates-actions-heading" scope="col">Acciones</th>}</tr></thead>
                <tbody role="rowgroup">
                  {visibleRows.map(({ branch, service, rate }) => (
                    <tr role="row" key={`${branch.id}:${service.id}`}>
                      <td role="cell" className="rates-table__service">{service.nombre}</td>
                      <td role="cell" className="rates-table__branch">{branch.nombre}</td>
                      <td role="cell" className="rates-table__amount">{rate ? rateMoney(rate.importe) : 'Sin tarifa'}</td>
                      <td role="cell" className="rates-table__state">
                        {rate ? <span className={`rates-status rates-status--${rate.estado ? 'active' : 'inactive'}`}>{rate.estado ? 'Activa' : 'Inactiva'}</span> : '—'}
                      </td>
                      <td role="cell" className="rates-table__date">
                        {rate ? <time dateTime={rate.fechaVigencia}><span className="rates-mobile-label">Desde </span>{effectiveDate.format(new Date(rate.fechaVigencia))}</time> : '—'}
                      </td>
                      {canManage && (
                        <td role="cell" className="rates-table__actions">
                          {rate ? (
                            <div className="rates-actions">
                              <button type="button" className="button button--secondary button--small" aria-label="Editar importe" onClick={() => setDialog({ kind: 'edit', rate })}>Editar</button>
                              <button type="button" className="button button--ghost button--small" aria-label="Ver historial" onClick={() => setDialog({ kind: 'history', rate })}>Historial</button>
                              <button type="button" className={`button button--small ${rate.estado ? 'rates-actions__deactivate' : 'button--secondary'}`} aria-label={rate.estado ? 'Inactivar tarifa' : 'Reactivar tarifa'} disabled={Boolean(updatingRateId)} onClick={() => void toggleRate(rate)}>
                                {updatingRateId === rate.id ? 'Procesando…' : rate.estado ? 'Inactivar' : 'Reactivar'}
                              </button>
                            </div>
                          ) : null}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <CatalogPagination
              label="Paginación de tarifas"
              page={currentPage}
              pageSize={pageSize}
              total={tableRows.length}
              onPageChange={setPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setPage(1);
              }}
            />
          </>
        )}
      </div>

      {canManage && dialog && (dialog.kind === 'history' ? (
        <RateHistoryDialog rate={dialog.rate} onClose={() => setDialog(null)} />
      ) : (
        <RateFormDialog
          rate={dialog.kind === 'edit' ? dialog.rate : null}
          initialBranch={filterBranch}
          branches={branches}
          services={services}
          onClose={() => setDialog(null)}
          onSaved={handleSaved}
        />
      ))}
    </section>
  );
}
