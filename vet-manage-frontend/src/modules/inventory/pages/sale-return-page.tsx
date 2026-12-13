import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../auth/auth-context';
import { SaleReturnForm } from '../components/sale-return-form';
import { inventoryApi } from '../services/inventory-api';
import type { Sale } from '../types';
import './sale-return-page.css';

const manualOption = 'manual';

export function SaleReturnPage() {
  const { hasPermission } = useAuth();
  const canListSales = hasPermission('inventory:read');
  const [params, setParams] = useSearchParams();
  const saleId = params.get('saleId') ?? '';
  const [manual, setManual] = useState(false);
  const [lookup, setLookup] = useState(saleId);
  const [invalidLookup, setInvalidLookup] = useState(false);
  const [lockedSale, setLockedSale] = useState('');
  const [sales, setSales] = useState<Sale[]>([]);
  const [listStatus, setListStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!canListSales) return;
    let active = true;
    inventoryApi.listSales().then(result => {
      if (active) { setSales(result); setListStatus('ready'); }
    }).catch(() => { if (active) setListStatus('error'); });
    return () => { active = false; };
  }, [canListSales, attempt]);

  function choose(id: string) {
    setLockedSale('');
    setParams(id ? { saleId: id } : {}, { replace: true });
    setInvalidLookup(false);
  }

  function findSale(event: FormEvent) {
    event.preventDefault();
    const id = lookup.trim();
    if (!id) { setInvalidLookup(true); return; }
    choose(id);
  }

  return (
    <section className="inventory-page inventory-form-page sale-return-page">
      <header className="page-heading">
        <div><h2>Devoluciones de accesorios</h2><p>Registra las unidades devueltas contra la venta y el lote originales.</p></div>
        {canListSales && <Link className="button button--ghost" to="/inventory/sales">Historial de ventas</Link>}
      </header>
      <div className="product-form">
        <fieldset className="form-section sale-return-origin" disabled={Boolean(saleId && saleId === lockedSale)}>
          <legend className="sr-only">Venta de origen</legend>
          {canListSales && <label className="field">
            <span>Venta de origen</span>
            <select value={manual ? manualOption : saleId} onChange={event => {
              const id = event.target.value;
              setManual(id === manualOption);
              setLookup('');
              choose(id === manualOption ? '' : id);
            }}>
              <option value="">{listStatus === 'loading' ? 'Cargando ventas…' : 'Selecciona una venta'}</option>
              {saleId && !sales.some(sale => sale.id === saleId) && <option value={saleId}>Venta {saleId.slice(0, 8).toUpperCase()}</option>}
              {sales.map(sale => <option key={sale.id} value={sale.id}>
                {sale.id.slice(0, 8).toUpperCase()} · {new Date(sale.createdAt).toLocaleDateString('es-EC')} · {sale.items[0]?.productName ?? 'Venta'} · ${Number(sale.total).toFixed(2)}
              </option>)}
              <option value={manualOption}>Buscar por ID completo…</option>
            </select>
          </label>}
          {canListSales && listStatus === 'error' && <div className="sale-return-notice" role="alert">
            No se pudieron cargar las ventas recientes.
            <button className="button button--ghost button--small" type="button" onClick={() => { setListStatus('loading'); setAttempt(value => value + 1); }}>Reintentar</button>
          </div>}
          {canListSales && listStatus === 'ready' && !sales.length && !saleId && <p role="status">Todavía no hay ventas en el historial.</p>}
          {(manual || !canListSales) && <form className="sale-lookup" onSubmit={findSale}>
            <label className="field"><span>ID completo de la venta</span>
              <input value={lookup} aria-invalid={invalidLookup} onChange={event => { setLookup(event.target.value); if (saleId) choose(''); setInvalidLookup(false); }} />
            </label>
            <button className="button button--secondary" type="submit">Consultar venta</button>
            {invalidLookup && <span className="field-error" role="alert">Debe seleccionar una venta confirmada</span>}
          </form>}
        </fieldset>
        {saleId ? <SaleReturnForm key={saleId} saleId={saleId} onBusy={busy => setLockedSale(busy ? saleId : '')} /> :
          <p className="sale-return-placeholder">Selecciona una venta para consultar sus accesorios y unidades pendientes.</p>}
      </div>
    </section>
  );
}
