import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../../auth/auth-context';
import { formatMoney, formatOrderDate, purchaseOrderApiErrorMessage } from '../schemas/purchase-order';
import { formatDateOnly, formatReceiptDate, formatReceivedQuantity } from '../schemas/purchase-order-receipt';
import { purchaseOrdersApi } from '../services/purchase-orders-api';
import { PURCHASE_ORDER_STATUS_LABELS, type PurchaseOrder, type PurchaseOrderReceipt } from '../types';
import './purchase-orders-page.css';

// HU-27, escenario 3: consulta de una orden de compra.
// HU-28: muestra lo recibido y el historial de recepciones.
export function PurchaseOrderDetailPage() {
  const { id = '' } = useParams<{ id: string }>();
  const { hasPermission } = useAuth();
  const canReceive = hasPermission('purchase-orders:receive');
  const [order, setOrder] = useState<PurchaseOrder | null>(null);
  const [receipts, setReceipts] = useState<PurchaseOrderReceipt[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const loading = loadedId !== id;

  useEffect(() => {
    let current = true;
    purchaseOrdersApi.get(id).then((result) => {
      if (current) { setOrder(result); setError(null); }
    }).catch((cause: unknown) => {
      if (current) { setOrder(null); setError(purchaseOrderApiErrorMessage(cause, 'No se pudo cargar la orden de compra.')); }
    }).finally(() => {
      if (current) setLoadedId(id);
    });
    return () => { current = false; };
  }, [id]);

  useEffect(() => {
    let current = true;
    purchaseOrdersApi.listReceipts(id).then((result) => {
      if (current) setReceipts(result);
    }).catch(() => {
      if (current) setReceipts([]);
    });
    return () => { current = false; };
  }, [id]);

  const receivable = order?.status === 'PENDING' || order?.status === 'PARTIALLY_RECEIVED';

  return (
    <section className="inventory-page purchase-orders-page">
      <Link className="back-link" to="/inventory/purchase-orders">← Volver a órdenes de compra</Link>
      {loading ? (
        <div className="empty-state" role="status">Cargando orden de compra…</div>
      ) : error || !order ? (
        <div className="purchase-order-message purchase-order-message--error" role="alert"><p>{error ?? 'Orden de compra no encontrada'}</p></div>
      ) : (
        <>
          <div className="page-heading">
            <div>
              <span className="eyebrow">Inventario · Compras</span>
              <h2>Orden de compra {order.code}</h2>
              <p>
                {receivable
                  ? 'Las existencias se actualizan al registrar la recepción, solo por las cantidades recibidas.'
                  : 'La orden fue recibida en su totalidad.'}
              </p>
            </div>
            <div className="purchase-order-detail-actions">
              <span className="status-badge purchase-order-status">{PURCHASE_ORDER_STATUS_LABELS[order.status]}</span>
              {receivable && canReceive && (
                <Link className="button button--primary" to={`/inventory/purchase-orders/${encodeURIComponent(order.id)}/receive`}>
                  Registrar recepción
                </Link>
              )}
            </div>
          </div>

          <dl className="catalog-card purchase-order-summary">
            <div><dt>Número</dt><dd>{order.code}</dd></div>
            <div><dt>Fecha</dt><dd>{formatOrderDate(order.orderDate)}</dd></div>
            <div><dt>Proveedor</dt><dd>{order.supplier.businessName}<small>RUC {order.supplier.ruc}</small></dd></div>
            <div><dt>Estado</dt><dd>{PURCHASE_ORDER_STATUS_LABELS[order.status]}</dd></div>
          </dl>

          <div className="catalog-card">
            <div className="product-table-wrap">
              <table className="product-table purchase-order-table">
                <caption className="sr-only">Productos de la orden {order.code}</caption>
                <thead>
                  <tr><th scope="col">Código</th><th scope="col">Producto</th><th scope="col">Cantidad</th><th scope="col">Recibida</th><th scope="col">Pendiente</th><th scope="col">Precio unitario</th><th scope="col">Subtotal</th></tr>
                </thead>
                <tbody>
                  {order.items.map((item) => (
                    <tr key={item.id}>
                      <td><span className="code-pill">{item.product.code}</span></td>
                      <td><strong>{item.product.name}</strong></td>
                      <td className="price-cell">{item.quantity}</td>
                      <td className="price-cell">{item.receivedQuantity}</td>
                      <td className="price-cell">{item.pendingQuantity}</td>
                      <td className="price-cell">{formatMoney(item.unitPrice)}</td>
                      <td className="price-cell">{formatMoney(item.subtotal)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr><th scope="row" colSpan={6}>Total</th><td className="price-cell"><strong>{formatMoney(order.total)}</strong></td></tr>
                </tfoot>
              </table>
            </div>
          </div>

          <div className="catalog-card purchase-order-receipts">
            <h3>Recepciones registradas</h3>
            {receipts.length === 0 ? (
              <p className="purchase-order-receipts__empty">Aún no se registraron recepciones para esta orden.</p>
            ) : (
              <ul className="purchase-order-receipts__list">
                {receipts.map((receipt) => (
                  <li key={receipt.id}>
                    <header>
                      <strong>{formatReceiptDate(receipt.receivedAt)}</strong>
                      <span>{receipt.user.firstName} {receipt.user.lastName}</span>
                    </header>
                    <ul>
                      {receipt.items.map((item) => (
                        <li key={item.id}>
                          {item.product.code} · {item.product.name}: {formatReceivedQuantity(item.quantity)} · lote {item.batch.code} · caduca {formatDateOnly(item.batch.expirationDate)}
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </section>
  );
}
