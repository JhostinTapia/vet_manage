import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { ApiError } from '../../../infrastructure/api/http-client';
import { useAuth } from '../../auth/auth-context';
import { schedulingApi } from '../services/scheduling-api';
import type { Branch } from '../types';
import { ratesApi, type Rate, type RateService } from './rates-api';
import { useToast } from '../../../common/components/toast-context';


export const INVALID_RATE_MESSAGE = 'Ingrese un importe mayor a cero con hasta dos decimales';
export const REQUIRED_RATE_MESSAGE = 'El campo tarifa es obligatorio';
export const FORBIDDEN_RATE_MESSAGE = 'No tiene permisos para esta acción';

function globalErrorMessage(cause: unknown, fallback: string) {
  if (cause instanceof ApiError && cause.status === 403) return FORBIDDEN_RATE_MESSAGE;
  if (cause instanceof ApiError && cause.status >= 500) return cause.message || fallback;
  if (cause instanceof TypeError) return fallback;
  return '';
}

function operationErrorMessage(cause: unknown, fallback: string) {
  return cause instanceof Error ? cause.message : fallback;
}

function RateHistory({ rate, close }: { rate: Rate; close: () => void }) {
  const [items, setItems] = useState<Awaited<ReturnType<typeof ratesApi.history>> | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let current = true;
    ratesApi.history(rate.id).then(rows => { if (current) setItems(rows); })
      .catch((cause: unknown) => { if (current) setError(operationErrorMessage(cause, 'No se pudo cargar el historial')); });
    return () => { current = false; };
  }, [rate.id]);
  const labels = { REGISTRO: 'Registro', CAMBIO_IMPORTE: 'Cambio de importe', INACTIVACION: 'Inactivación', REACTIVACION: 'Reactivación' };
  const date = (value: string) => new Date(value).toLocaleString('es-EC', { timeZone: 'America/Guayaquil' });
  const money = (value: string | null) => value === null ? '—' : 'USD ' + Number(value).toFixed(2);
  return <section aria-label="Historial de tarifa">
    <h3>Historial · {rate.servicio.nombre} · {rate.sucursal.nombre}</h3>
    <button type="button" onClick={close}>Cerrar historial</button>
    {error ? <p role="alert">{error}</p> : !items ? <p role="status">Cargando historial…</p> : !items.length ? <p>Sin movimientos registrados</p> :
      <ol>{items.map(item => <li key={item.id}><strong>{labels[item.tipo]}</strong> · {date(item.fechaHora)}
        {' · '}{item.hasta ? 'Hasta ' + date(item.hasta) : item.vigente ? 'Vigente' : 'Inactiva'}
        {' · Anterior '}{money(item.importeAnterior)}{' · Nuevo '}{money(item.importeNuevo)}
        {' · '}{item.responsable ?? 'Responsable no registrado'}</li>)}</ol>}
  </section>;
}

export function RatesPage() {
  const { hasPermission } = useAuth();
  const canRead = hasPermission('rates:read');
  const canManage = hasPermission('rates:manage');
  const [branches, setBranches] = useState<Branch[]>([]);
  const [services, setServices] = useState<RateService[]>([]);
  const [rates, setRates] = useState<Rate[]>([]);
  const [historyRate, setHistoryRate] = useState<Rate | null>(null);
  const [loading, setLoading] = useState(true);
  const [filterBranch, setFilterBranch] = useState('');
  const [search, setSearch] = useState('');
  const [branchId, setBranchId] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [amount, setAmount] = useState('');
  const [editing, setEditing] = useState<Rate | null>(null);
  const [saving, setSaving] = useState(false);
  const amountInput = useRef<HTMLInputElement>(null);
  const [submitted, setSubmitted] = useState(false);
  const [amountError, setAmountError] = useState('');
  const [globalError, setGlobalError] = useState('');
  const [operationError, setOperationError] = useState('');
  const [message, setMessage] = useState('');
  const [updatingServiceId, setUpdatingServiceId] = useState('');
  const { confirm } = useToast();

  useEffect(() => {
    if (!canRead) return;
    void Promise.all([schedulingApi.listBranches(), ratesApi.listServices(), ratesApi.list()])
      .then(([branchItems, serviceItems, rateItems]) => {
        setBranches(branchItems);
        setServices(serviceItems);
        setRates(rateItems);
        if (branchItems[0]) setBranchId(branchItems[0].id);
        setServiceId(serviceItems.find((service) => service.estado)?.id ?? serviceItems[0]?.id ?? '');
      })
      .catch((cause: unknown) => {
        const globalError = globalErrorMessage(cause, 'No se pudo cargar el catálogo de tarifas');
        setGlobalError(globalError);
        setOperationError(globalError ? '' : operationErrorMessage(cause, 'No se pudo cargar el catálogo de tarifas'));
      }).finally(() => setLoading(false));
  }, [canRead]);

  const tableRows = useMemo(() => branches.flatMap((branch) => services.map((service) => {
    const serviceRates = rates.filter((rate) => rate.sucursalId === branch.id && rate.servicioId === service.id);
    const rate = serviceRates.find((item) => item.estado) ?? serviceRates[0];
    return { branch, service, rate };
  })).filter(({ branch, service, rate }) => (!filterBranch || filterBranch === branch.id)
    && (canManage || (rate?.estado && service.estado))
    && service.nombre.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())),
  [branches, services, rates, filterBranch, search, canManage]);

  function parseAmount(raw: string): number | null {
    if (raw.trim() === '') {
      setAmountError(editing ? REQUIRED_RATE_MESSAGE : INVALID_RATE_MESSAGE);
      return null;
    }
    const normalized = raw.trim().replace(',', '.');
    if (!/^\d{1,10}(\.\d{1,2})?$/.test(normalized) || Number(normalized) <= 0) {
      setAmountError(INVALID_RATE_MESSAGE);
      return null;
    }
    const value = Number(normalized);
    return value;
  }

  async function save() {
    setGlobalError('');
    setOperationError('');
    setMessage('');
    setAmountError('');
    if (!canManage) {
      setGlobalError(FORBIDDEN_RATE_MESSAGE);
      return;
    }
    setSubmitted(true);
    if (!branchId || !serviceId) return;
    if (amountInput.current?.validity.badInput) {
      setAmountError(INVALID_RATE_MESSAGE);
      return;
    }
    const value = parseAmount(amount);
    if (value === null) return;
    setSaving(true);
    try {
      const saved = editing
        ? await ratesApi.update(editing.id, value)
        : await ratesApi.save({ servicioId: serviceId, sucursalId: branchId, importe: value });
      setRates((current) => current.filter((rate) => rate.id !== saved.id).concat(saved));
      setSubmitted(false);
      setEditing(null);
      setAmount('');
      setMessage('Tarifa guardada correctamente');
    } catch (cause) {
      const globalError = globalErrorMessage(cause, 'No se pudo guardar la tarifa');
      setGlobalError(globalError);
      setOperationError(globalError ? '' : operationErrorMessage(cause, 'No se pudo guardar la tarifa'));
    } finally {
      setSaving(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void save();
  }

  async function toggleRate(rate: Rate) {
    if (rate.estado && !await confirm(`¿Inactivar la tarifa de ${rate.servicio.nombre} en ${rate.sucursal.nombre}?`, 'Inactivar', 'danger')) return;
    setUpdatingServiceId(rate.id);
    setOperationError('');
    setMessage('');
    try {
      const updated = await ratesApi.setStatus(rate.id, !rate.estado);
      setRates(current => current.map(item => item.id === updated.id ? updated : item));
      setMessage(updated.estado ? 'Tarifa reactivada correctamente' : 'Tarifa inactivada correctamente');
    } catch (error) {
      setOperationError(operationErrorMessage(error, 'No se pudo cambiar el estado'));
    } finally {
      setUpdatingServiceId('');
    }
  }

  if (!canRead) {
    return <section className="empty-page" role="alert"><h2>{FORBIDDEN_RATE_MESSAGE}</h2></section>;
  }

  return (
    <section className="scheduling-page">
      <div className="page-heading">
        <div><span className="eyebrow">Agenda</span><h2>Tarifas</h2><p>Mantenga el catálogo de tarifas por sucursal y servicio.</p></div>
      </div>
      {globalError && <p className="form-error" role="alert">{globalError}</p>}
      {message && <p className="form-success" role="status">{message}</p>}
      <label className="field">Filtrar por sucursal<select value={filterBranch} onChange={e => setFilterBranch(e.target.value)}>
        <option value="">Todas las sucursales</option>
        {branches.map(branch => <option key={branch.id} value={branch.id}>{branch.nombre}</option>)}
      </select></label>
      <label className="field">Buscar servicio<input value={search} onChange={e => setSearch(e.target.value)} /></label>
      {canManage && <form className="rates-form" onSubmit={handleSubmit} noValidate>
        <h3>{editing ? 'Cambiar importe' : 'Registrar tarifa'}</h3>
        {editing && <p>Importe vigente USD {Number(editing.importe).toFixed(2)} <button type="button" disabled={saving} onClick={() => { setEditing(null); setAmount(''); }}>Cancelar</button></p>}
        <label className="field"><span>Sucursal</span>
          <select aria-label="Sucursal" disabled={Boolean(editing) || saving} value={branchId} onChange={(event) => setBranchId(event.target.value)}>
            <option value="">Seleccione la sucursal</option>
            {branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.nombre}</option>)}
          </select>
          {submitted && !branchId && <small role="alert">Seleccione la sucursal</small>}
        </label>
        <label className="field"><span>Servicio</span>
          <select aria-label="Servicio" disabled={Boolean(editing) || saving} value={serviceId} onChange={(event) => setServiceId(event.target.value)}>
            <option value="">Seleccione el servicio</option>
            {services.map((service) => <option key={service.id} value={service.id}>{service.nombre}</option>)}
          </select>
          {submitted && !serviceId && <small role="alert">Seleccione el servicio</small>}
        </label>
        <label className="field"><span>Tarifa USD <b>*</b></span>
          <input
            ref={amountInput}
            aria-label="Tarifa USD"
            type="text" inputMode="decimal" disabled={saving}
            value={amount}
            onChange={(event) => {
              setAmount(event.target.value);
              setAmountError('');
            }}
            placeholder="20.00"
            aria-invalid={Boolean(amountError)}
            aria-describedby={amountError ? 'rate-amount-error' : undefined}
          />
          {amountError && <small id="rate-amount-error" className="field-error" role="alert">{amountError}</small>}
        </label>
        <button
          type="submit"
          className="button button--primary mt-4"
          disabled={saving}
        >
          Guardar
        </button>
        {operationError && <p className="field-error" role="alert">{operationError}</p>}
      </form>}
      {loading && <p role="status">Cargando tarifas…</p>}
      {!loading && !tableRows.length && !globalError && !operationError && <p>No hay tarifas para los filtros seleccionados</p>}
      <div className="product-table-wrap">
        <table className="product-table" aria-label="Tarifas">
          <thead>
            <tr><th>Sucursal</th><th>Servicio</th><th>Tarifa</th><th>Estado</th><th>Desde</th>{canManage && <th>Acciones</th>}</tr>
          </thead>
          <tbody>
            {tableRows.map(({ branch, service, rate }) => {
              const isActive = Boolean(rate?.estado);
              return (
                <tr key={`${branch.id}-${service.id}`}>
                  <td>{branch.nombre}</td>
                  <td>{service.nombre}</td>
                  <td className="price-cell">{rate ? `USD ${Number(rate.importe).toFixed(2)}` : 'Sin tarifa'}</td>
                  <td><span className={`tag  ${isActive ? 'tag-green' : 'tag-red'
                          }`}>{!rate ? '—' : isActive ? 'Activa' : 'Inactiva'}</span></td>
                  <td>{rate ? new Date(rate.fechaVigencia).toLocaleDateString('es-EC', { timeZone: 'America/Guayaquil' }) : '—'}</td>
                  {canManage && (
                    <td>
                      {rate && <button type="button" className="button button--small" disabled={saving} onClick={() => {
                        setEditing(rate);
                        setBranchId(branch.id);
                        setServiceId(service.id);
                        setAmount('');
                        setAmountError('');
                        amountInput.current?.focus();
                      }}>Cambiar importe</button>}
                      {rate && <button type="button" className="button button--small" onClick={() => setHistoryRate(rate)}>Ver historial</button>}
                      {rate && <button className="button button--small" type="button" disabled={Boolean(updatingServiceId)} onClick={() => void toggleRate(rate)}>
                        {rate.estado ? 'Inactivar tarifa' : 'Reactivar tarifa'}
                      </button>}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {historyRate && canManage && <RateHistory key={historyRate.id} rate={historyRate} close={() => setHistoryRate(null)} />}
      {!canManage && operationError && <p className="field-error" role="alert">{operationError}</p>}
    </section>
  );
}
