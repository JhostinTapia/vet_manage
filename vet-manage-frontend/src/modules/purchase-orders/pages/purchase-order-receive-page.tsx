import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useToast } from '../../../common/components/toast-context';
import {
  buildReceiptInput,
  hasReceiptErrors,
  receiptApiErrors,
  validateReceiptDraft,
  formatReceivedQuantity,
  type PurchaseOrderReceiptDraft,
  type ReceiptErrors,
} from '../schemas/purchase-order-receipt';
import { purchaseOrderApiErrorMessage } from '../schemas/purchase-order';
import { purchaseOrdersApi } from '../services/purchase-orders-api';
import { PURCHASE_ORDER_STATUS_LABELS, type PurchaseOrder } from '../types';
import './purchase-orders-page.css';

const NO_ERRORS: ReceiptErrors = { lines: {} };

// HU-28: el Bodeguero registra las cantidades recibidas, con lote y caducidad.
export function PurchaseOrderReceivePage() {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [order, setOrder] = useState<PurchaseOrder | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<PurchaseOrderReceiptDraft>({ lines: [] });
  const [errors, setErrors] = useState<ReceiptErrors>(NO_ERRORS);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const loading = loadedId !== id;

  useEffect(() => {
    let current = true;
    purchaseOrdersApi.get(id).then((result) => {
      if (!current) return;
      setOrder(result);
      setDraft({
        lines: result.items.map((item) => ({
          key: item.id,
          purchaseOrderItemId: item.id,
          pendingQuantity: item.pendingQuantity,
          quantity: '',
          batchCode: '',
          expirationDate: '',
        })),
      });
      setLoadError(null);
    }).catch((cause: unknown) => {
      if (current) {
        setOrder(null);
        setLoadError(purchaseOrderApiErrorMessage(cause, 'No se pudo cargar la orden de compra.'));
      }
    }).finally(() => {
      if (current) setLoadedId(id);
    });
    return () => { current = false; };
  }, [id]);

  function updateLine(key: string, field: 'quantity' | 'batchCode' | 'expirationDate', value: string) {
    setDraft((current) => ({
      ...current,
      lines: current.lines.map((line) => (line.key === key ? { ...line, [field]: value } : line)),
    }));
    setErrors((current) => {
      const line = current.lines[key];
      if (!line) return current;
      return { ...current, items: undefined, lines: { ...current.lines, [key]: { ...line, [field]: undefined } } };
    });
    setFormError(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !order) return;

    const validation = validateReceiptDraft(draft);
    setErrors(validation);
    if (hasReceiptErrors(validation)) {
      setFormError('Revise los datos marcados para confirmar la recepción.');
      return;
    }

    setFormError(null);
    setSaving(true);
    try {
      const updated = await purchaseOrdersApi.registerReceipt(id, buildReceiptInput(draft));
      showToast(`Recepción registrada. La orden quedó ${PURCHASE_ORDER_STATUS_LABELS[updated.status].toLowerCase()}.`, 'success');
      navigate(`/inventory/purchase-orders/${encodeURIComponent(id)}`);
    } catch (cause) {
      const message = purchaseOrderApiErrorMessage(cause, 'No se pudo registrar la recepción.');
      setErrors(receiptApiErrors(cause, draft));
      setFormError(message);
      showToast(message, 'error');
      setSaving(false);
    }
  }

  const receivable = order?.status === 'PENDING' || order?.status === 'PARTIALLY_RECEIVED';

  return (
    <section className="inventory-page purchase-orders-page">
      <Link className="back-link" to={`/inventory/purchase-orders/${encodeURIComponent(id)}`}>← Volver a la orden</Link>
      {loading ? (
        <div className="empty-state" role="status">Cargando orden de compra…</div>
      ) : loadError || !order ? (
        <div className="purchase-order-message purchase-order-message--error" role="alert"><p>{loadError ?? 'Orden de compra no encontrada'}</p></div>
      ) : !receivable ? (
        <div className="purchase-order-message purchase-order-message--error" role="alert">
          <p>La orden de compra ya fue recibida y no admite nuevas recepciones.</p>
        </div>
      ) : (
        <>
          <div className="page-heading">
            <div>
              <span className="eyebrow">Inventario · Compras</span>
              <h2>Registrar recepción de {order.code}</h2>
              <p>Ingrese las cantidades recibidas. Cada producto requiere el código de su lote y la fecha de caducidad.</p>
            </div>
            <span className="status-badge purchase-order-status">{PURCHASE_ORDER_STATUS_LABELS[order.status]}</span>
          </div>

          <form className="product-form purchase-order-form" onSubmit={(event) => void submit(event)} noValidate>
            {formError && <p className="purchase-order-message purchase-order-message--error" role="alert">{formError}</p>}

            <section className="form-section" aria-labelledby="purchase-order-receipt-heading">
              <div className="form-section__heading">
                <span className="section-number" aria-hidden="true">01</span>
                <div>
                  <h3 id="purchase-order-receipt-heading">Productos recibidos</h3>
                  <p>Deje vacía la cantidad de los productos que aún no se reciben. No se puede superar lo pendiente.</p>
                </div>
              </div>

              <div className="purchase-order-lines">
                {order.items.map((item, index) => {
                  const line = draft.lines.find(({ key }) => key === item.id);
                  if (!line) return null;
                  const lineErrors = errors.lines[item.id] ?? {};
                  const number = index + 1;
                  const alreadyReceived = item.receivedQuantity;
                  return (
                    <fieldset className="purchase-order-line purchase-order-line--receipt" key={item.id}>
                      <legend className="sr-only">Producto {number}</legend>
                      <div className="purchase-order-line__product">
                        <span className="field-label">Producto {number}</span>
                        <strong>{item.product.code} · {item.product.name}</strong>
                        <small>
                          Solicitado {formatReceivedQuantity(item.quantity)} · recibido {formatReceivedQuantity(alreadyReceived)} ·{' '}
                          pendiente {formatReceivedQuantity(item.pendingQuantity)}
                        </small>
                      </div>
                      <label className="field">
                        <span>Cantidad recibida</span>
                        <input
                          inputMode="numeric"
                          value={line.quantity}
                          placeholder={`Máx. ${item.pendingQuantity}`}
                          aria-label={`Cantidad recibida del producto ${number}`}
                          aria-invalid={Boolean(lineErrors.quantity)}
                          disabled={saving}
                          onChange={(event) => updateLine(item.id, 'quantity', event.target.value)}
                        />
                        {lineErrors.quantity && <small className="field-error" role="alert">{lineErrors.quantity}</small>}
                      </label>
                      <label className="field">
                        <span>Código del lote</span>
                        <input
                          value={line.batchCode}
                          placeholder="Ej. L-2026-001"
                          aria-label={`Código del lote del producto ${number}`}
                          aria-invalid={Boolean(lineErrors.batchCode)}
                          disabled={saving}
                          onChange={(event) => updateLine(item.id, 'batchCode', event.target.value)}
                        />
                        {lineErrors.batchCode && <small className="field-error" role="alert">{lineErrors.batchCode}</small>}
                      </label>
                      <label className="field">
                        <span>Fecha de caducidad</span>
                        <input
                          type="date"
                          value={line.expirationDate}
                          aria-label={`Fecha de caducidad del producto ${number}`}
                          aria-invalid={Boolean(lineErrors.expirationDate)}
                          disabled={saving}
                          onChange={(event) => updateLine(item.id, 'expirationDate', event.target.value)}
                        />
                        {lineErrors.expirationDate && <small className="field-error" role="alert">{lineErrors.expirationDate}</small>}
                      </label>
                    </fieldset>
                  );
                })}
                {errors.items && <p className="field-error purchase-order-lines__error" role="alert">{errors.items}</p>}
              </div>
            </section>

            <div className="form-actions">
              <Link className="button button--ghost" to={`/inventory/purchase-orders/${encodeURIComponent(id)}`}>Cancelar</Link>
              <button className="button button--primary" type="submit" disabled={saving}>
                {saving ? 'Registrando…' : 'Confirmar recepción'}
              </button>
            </div>
          </form>
        </>
      )}
    </section>
  );
}
