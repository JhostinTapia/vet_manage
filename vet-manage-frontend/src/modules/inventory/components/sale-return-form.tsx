import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useToast } from '../../../common/components/toast-context';
import { ApiError } from '../../../infrastructure/api/http-client';
import { validateSaleReturn, type SaleReturnFields } from '../schemas/sale-return';
import { inventoryApi } from '../services/inventory-api';
import type { ReturnableSaleItem, SaleReturnDraft } from '../types';

const empty: SaleReturnFields = { saleDetailId: '', quantity: '', reason: '', condition: '' };
type Pending = { draft: SaleReturnDraft; key: string };

export function SaleReturnForm({ saleId, onBusy }: { saleId: string; onBusy: (busy: boolean) => void }) {
  const { confirm } = useToast();
  const [lines, setLines] = useState<ReturnableSaleItem[]>([]);
  const [load, setLoad] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);
  const [fields, setFields] = useState(empty);
  const [showErrors, setShowErrors] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    let active = true;
    inventoryApi.getReturnableItems(saleId).then(({ items }) => {
      if (!active) return;
      setLines(items);
      setFields(current => {
        if (items.some(item => item.saleDetailId === current.saleDetailId)) return current;
        return { ...empty, saleDetailId: items.length === 1 ? items[0].saleDetailId : '' };
      });
      setLoad('ready');
    }).catch(cause => {
      if (!active) return;
      setError(cause instanceof ApiError ? cause.message : 'No se pudo consultar la venta.');
      setLoad('error');
    });
    return () => { active = false; };
  }, [saleId, attempt]);

  const line = lines.find(item => item.saleDetailId === fields.saleDetailId);
  const validation = validateSaleReturn(saleId, fields, line);
  const errors = showErrors && !validation.valid ? validation.errors : {};
  const exhausted = line?.remainingQuantity === 0;

  function change(field: keyof SaleReturnFields, value: string) {
    setFields(current => ({ ...(field === 'saleDetailId' ? empty : current), [field]: value }));
    setError('');
    setNotice('');
    if (field === 'saleDetailId') setShowErrors(false);
  }

  function reload() {
    setLoad('loading');
    setAttempt(value => value + 1);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (locked.current || !line || load !== 'ready') {
      setShowErrors(true);
      return;
    }
    if (!validation.valid) { setShowErrors(true); return; }
    locked.current = true;
    setBusy(true);
    onBusy(true);
    setError('');
    setNotice('');
    let operation = pending;
    let awaitingResponse = false;
    try {
      if (!operation) {
        const { draft } = validation;
        const accepted = await confirm(
          `Devolver ${draft.quantity} de ${line.remainingQuantity} unidades pendientes de ${line.productName}, lote ${line.batchCode}. Motivo: ${draft.reason}. Estado: ${draft.condition}.`,
          'Confirmar devolución',
        );
        if (!accepted || !mounted.current) return;
        operation = { draft, key: crypto.randomUUID() };
        setPending(operation);
      }
      const result = await inventoryApi.registerSaleReturn(operation.draft, operation.key);
      if (!mounted.current) return;
      setLines(current => current.map(item => item.saleDetailId === result.saleDetailId
        ? { ...item, remainingQuantity: result.remainingQuantity, returnedQuantity: item.soldQuantity - result.remainingQuantity }
        : item));
      setFields({ ...empty, saleDetailId: result.saleDetailId });
      setPending(null);
      setShowErrors(false);
      setNotice('Devolución registrada correctamente');
    } catch (cause) {
      if (!mounted.current) return;
      if (cause instanceof ApiError && cause.status >= 400 && cause.status < 500 && cause.status !== 408) {
        setError(cause.errors.length ? cause.errors.join('. ') : cause.message);
        setPending(null);
        if (cause.status === 409 || cause.status === 400) reload();
      } else {
        awaitingResponse = Boolean(operation);
        setError(operation
          ? 'No se pudo confirmar el resultado. Reintenta la misma devolución para comprobar si quedó registrada.'
          : 'No se pudo iniciar la devolución. Vuelve a intentarlo.');
      }
    } finally {
      locked.current = false;
      if (mounted.current) setBusy(false);
      if (mounted.current && !awaitingResponse) onBusy(false);
    }
  }

  if (load === 'error') return <div className="sale-return-notice form-section" role="alert">
    {error}<button className="button button--ghost" type="button" onClick={() => { setError(''); reload(); }}>Reintentar consulta</button>
  </div>;
  if (load === 'loading') return <p className="sale-return-placeholder" role="status">Consultando la venta…</p>;
  if (!lines.length) return <p className="sale-return-placeholder" role="status">Solo se permiten devoluciones de productos de la categoría Accesorios.</p>;

  return <form noValidate onSubmit={submit} aria-label="Registrar devolución">
    <fieldset className="form-section sale-return-fields" disabled={busy || Boolean(pending)}>
      <legend className="sr-only">Accesorio y detalle de la devolución</legend>
      <label className="field">
        <span>Producto y lote</span>
        <select required value={fields.saleDetailId} onChange={e => change('saleDetailId', e.target.value)}
          aria-invalid={Boolean(errors.saleDetailId)} aria-describedby={errors.saleDetailId ? 'return-line-error' : undefined}>
          <option value="">Selecciona el accesorio y su lote</option>
          {lines.map(item => <option key={item.saleDetailId} value={item.saleDetailId}>
            {item.productName} · {item.batchCode} · {item.remainingQuantity} {item.remainingQuantity === 1 ? 'pendiente' : 'pendientes'}
          </option>)}
        </select>
      </label>
      {errors.saleDetailId && <small id="return-line-error" className="field-error" role="alert">{errors.saleDetailId}</small>}
      {line && <dl className="sale-return-balances" aria-label="Unidades de la venta">
        <div><dt>Vendidas</dt><dd>{line.soldQuantity}</dd></div>
        <div><dt>Ya devueltas</dt><dd>{line.returnedQuantity}</dd></div>
        <div><dt>Pendientes de devolver</dt><dd>{line.remainingQuantity}</dd></div>
      </dl>}
      {exhausted ? <p className="sale-return-notice" role="status">No existen unidades pendientes de devolución</p> :
        <div className="form-grid sale-return-detail">
          <label className="field"><span>Unidades a devolver</span>
            <input required inputMode="numeric" value={fields.quantity} onChange={e => change('quantity', e.target.value)}
              aria-invalid={Boolean(errors.quantity)} aria-describedby={errors.quantity ? 'return-qty-error' : undefined} />
            {errors.quantity && <small id="return-qty-error" className="field-error" role="alert">{errors.quantity}</small>}
          </label>
          <label className="field"><span>Estado del accesorio</span>
            <select required value={fields.condition} onChange={e => change('condition', e.target.value)}
              aria-invalid={Boolean(errors.condition)} aria-describedby={errors.condition ? 'return-condition-error' : undefined}>
              <option value="">Selecciona el estado</option><option>Apto para venta</option><option>No apto para venta</option>
            </select>
            {errors.condition && <small id="return-condition-error" className="field-error" role="alert">{errors.condition}</small>}
          </label>
          <label className="field form-grid__full"><span>Motivo de la devolución</span>
            <textarea required rows={2} value={fields.reason} onChange={e => change('reason', e.target.value)}
              aria-invalid={Boolean(errors.reason)} aria-describedby={errors.reason ? 'return-reason-error' : undefined} />
            {errors.reason && <small id="return-reason-error" className="field-error" role="alert">{errors.reason}</small>}
          </label>
        </div>}
    </fieldset>
    {error && <p className="sale-return-feedback field-error" role="alert">{error}</p>}
    {notice && <p className="batch-entry-summary sale-return-feedback" role="status">{notice}</p>}
    {!exhausted && <div className="form-actions">
      <button className="button button--primary" disabled={busy} type="submit">
        {busy ? 'Confirmando…' : pending ? 'Reintentar devolución' : 'Registrar devolución'}
      </button>
    </div>}
  </form>;
}
