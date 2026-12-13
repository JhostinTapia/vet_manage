import { useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import type { Product, ProductBatch, ProductDetail, PromotionDraft } from '../types';
import {
  mapPromotionApiErrors,
  validatePromotionDraft,
  type PromotionFieldErrors,
} from '../schemas/promotion';

export type PromotionProductState = 'idle' | 'loading' | 'error' | 'ready';
export type PromotionProductsState = 'loading' | 'error' | 'ready';
export type PromotionBatchInfo = Pick<ProductBatch, 'id' | 'code' | 'expirationDate' | 'availableQuantity'>;

type PromotionFormProps = {
  products: Product[];
  productsState: PromotionProductsState;
  selectedProductId: string;
  selectedProduct: ProductDetail | null;
  productState: PromotionProductState;
  productLoadError?: string;
  selectedBatchId: string;
  selectedBatch: PromotionBatchInfo | null;
  onProductChange: (productId: string) => void;
  onBatchChange: (batchId: string) => void;
  onRetryProducts: () => void;
  onRetryProduct: () => void;
  onSubmit: (draft: PromotionDraft) => Promise<void>;
};

type ApiFailure = { status?: number; message?: string; errors?: string[] };

const EMPTY_FIELDS = { percentage: '', startDate: '', endDate: '' };
const OFFICIAL_MESSAGES = [
  'El descuento debe ser mayor que 0 % y menor que 100 %',
  'La promoción no puede finalizar después de la fecha de caducidad del lote',
  'La fecha de finalización no puede ser anterior a la fecha de inicio',
  'El lote ya tiene una promoción registrada para ese período',
  'No se pueden configurar promociones para lotes caducados',
  'Solo se permiten promociones para lotes que caducan dentro de los próximos 30 días',
  'No se pueden configurar promociones para lotes sin existencias disponibles',
];

function errorMessage(cause: unknown) {
  const error = (cause && typeof cause === 'object' ? cause : {}) as ApiFailure;
  if (error.status === 401) return 'Tu sesión expiró. Inicia sesión nuevamente para continuar.';
  if (error.status === 403) return error.message || 'No tienes permiso para configurar promociones.';
  if (error.message && (error.status || OFFICIAL_MESSAGES.includes(error.message) || error.message === 'Lote no encontrado')) {
    return error.message;
  }
  if (cause instanceof TypeError || !error.message) {
    return 'No se pudo conectar con el servidor. Comprueba tu conexión e inténtalo de nuevo.';
  }
  return error.message;
}

export function PromotionForm({
  products,
  productsState,
  selectedProductId,
  selectedProduct,
  productState,
  productLoadError,
  selectedBatchId,
  selectedBatch,
  onProductChange,
  onBatchChange,
  onRetryProducts,
  onRetryProduct,
  onSubmit,
}: PromotionFormProps) {
  const [fields, setFields] = useState(EMPTY_FIELDS);
  const [errors, setErrors] = useState<PromotionFieldErrors>({});
  const [productError, setProductError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [saving, setSaving] = useState(false);
  const submitting = useRef(false);

  function updateField(field: keyof typeof EMPTY_FIELDS, value: string) {
    setFields((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setSubmitError('');
  }

  function updateProduct(value: string) {
    setProductError('');
    setErrors((current) => ({ ...current, batchId: undefined }));
    setSubmitError('');
    onProductChange(value);
  }

  function updateBatch(value: string) {
    setErrors((current) => ({ ...current, batchId: undefined }));
    setSubmitError('');
    onBatchChange(value);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;

    const productMissing = !selectedProductId || !selectedProduct;
    const validation = validatePromotionDraft({ ...fields, batchId: selectedBatchId }, selectedBatch);
    setProductError(productMissing ? 'Debe seleccionar un producto' : '');
    if (productMissing || !validation.valid) {
      if (!validation.valid) setErrors(validation.errors);
      setSubmitError('Revisa los campos indicados.');
      return;
    }

    submitting.current = true;
    setSaving(true);
    setErrors({});
    setSubmitError('');
    try {
      // Only send the four fields accepted by CreatePromotionDto. Product and
      // batch display data and the reference price are never sent by the client.
      await onSubmit(validation.value);
      setFields(EMPTY_FIELDS);
      setErrors({});
    } catch (cause) {
      const error = (cause && typeof cause === 'object' ? cause : {}) as ApiFailure;
      setSubmitError(errorMessage(cause));
      const mapped = mapPromotionApiErrors(error.errors ?? []);
      if (error.message) Object.assign(mapped, mapPromotionApiErrors([error.message]));
      setErrors(mapped);
    } finally {
      submitting.current = false;
      setSaving(false);
    }
  }

  const batchOptions = selectedProduct?.batches ?? [];
  const displayProduct = selectedProduct
    ?? (products.find((product) => product.id === selectedProductId) ?? null);

  return (
    <form className="product-form promotion-form" onSubmit={submit} noValidate aria-label="Configurar promoción">
      <fieldset className="promotion-form__fields" disabled={saving}>
        <section className="form-section" aria-labelledby="promotion-selection-title">
          <div className="form-section__heading">
            <span className="section-number">01</span>
            <div>
              <h3 id="promotion-selection-title">Producto y lote</h3>
              <p>Selecciona el lote al que se aplicará la promoción.</p>
            </div>
          </div>
          <div className="form-grid">
            <Field label="Producto" required>
              <select
                aria-label="Producto"
                value={selectedProductId}
                onChange={(event) => updateProduct(event.target.value)}
                disabled={productsState !== 'ready'}
                aria-invalid={Boolean(productError)}
                aria-describedby={productError ? 'promotion-product-error' : undefined}
              >
                <option value="">{productsState === 'loading' ? 'Cargando productos…' : 'Selecciona un producto'}</option>
                {displayProduct && !products.some(({ id }) => id === displayProduct.id) && (
                  <option value={displayProduct.id}>{displayProduct.code} · {displayProduct.name}</option>
                )}
                {products.map((product) => (
                  <option key={product.id} value={product.id}>{product.code} · {product.name}</option>
                ))}
              </select>
              {productError && <small id="promotion-product-error" className="field-error">{productError}</small>}
            </Field>
            <Field label="Lote" required>
              <select
                aria-label="Lote"
                value={selectedBatchId}
                onChange={(event) => updateBatch(event.target.value)}
                disabled={!selectedProduct || productState !== 'ready'}
                aria-invalid={Boolean(errors.batchId)}
                aria-describedby={errors.batchId ? 'promotion-batch-error' : undefined}
              >
                <option value="">
                  {productState === 'loading' ? 'Cargando lotes…' : 'Selecciona un lote'}
                </option>
                {selectedBatch && !batchOptions.some(({ id }) => id === selectedBatch.id) && (
                  <option value={selectedBatch.id} key={selectedBatch.id}>
                    {selectedBatch.code} · {selectedBatch.availableQuantity} unidades · caduca {selectedBatch.expirationDate}
                  </option>
                )}
                {batchOptions.map((batch) => (
                  <option key={batch.id} value={batch.id}>
                    {batch.code} · {batch.availableQuantity} unidades · caduca {batch.expirationDate}
                  </option>
                ))}
              </select>
              {errors.batchId && <small id="promotion-batch-error" className="field-error">{errors.batchId}</small>}
            </Field>
          </div>

          {productsState === 'loading' && <p className="promotion-form__hint" role="status">Cargando productos…</p>}
          {productsState === 'error' && (
            <div className="promotion-form__load-error" role="alert">
              <span>No se pudieron cargar los productos.</span>
              <button className="button button--ghost button--small" type="button" onClick={onRetryProducts}>Reintentar</button>
            </div>
          )}
          {productsState === 'ready' && products.length === 0 && !selectedProduct && (
            <p className="promotion-form__hint" role="status">No hay productos disponibles para seleccionar.</p>
          )}
          {productState === 'loading' && <p className="promotion-form__hint" role="status">Cargando lotes del producto…</p>}
          {productState === 'error' && (
            <div className="promotion-form__load-error" role="alert">
              <span>{productLoadError || 'No se pudo cargar el producto o el lote seleccionado.'}</span>
              <button className="button button--ghost button--small" type="button" onClick={onRetryProduct}>Reintentar</button>
            </div>
          )}
          {productState === 'ready' && selectedProduct && batchOptions.length === 0 && (
            <p className="promotion-form__hint" role="status">Este producto no tiene lotes registrados.</p>
          )}

          {displayProduct && selectedBatch && (
            <div className="promotion-lot-summary" aria-label="Información del producto y lote seleccionado">
              <div><span>Código del producto</span><strong>{displayProduct.code}</strong></div>
              <div><span>Producto</span><strong>{displayProduct.name}</strong></div>
              <div><span>Código del lote</span><strong>{selectedBatch.code}</strong></div>
              <div><span>Precio unitario</span><strong>${Number(displayProduct.unitPrice).toFixed(2)}</strong></div>
              <div><span>Fecha de caducidad</span><strong><time dateTime={selectedBatch.expirationDate}>{selectedBatch.expirationDate}</time></strong></div>
              <div><span>Existencias disponibles</span><strong>{selectedBatch.availableQuantity}</strong></div>
            </div>
          )}
        </section>

        <section className="form-section" aria-labelledby="promotion-period-title">
          <div className="form-section__heading">
            <span className="section-number">02</span>
            <div>
              <h3 id="promotion-period-title">Descuento y vigencia</h3>
              <p>Define el porcentaje y el período inclusivo de la promoción.</p>
            </div>
          </div>
          <div className="form-grid">
            <Field label="Porcentaje de descuento" required>
              <input
                type="number"
                inputMode="decimal"
                min="0.01"
                max="99.99"
                step="0.01"
                value={fields.percentage}
                onChange={(event) => updateField('percentage', event.target.value)}
                placeholder="Ej. 10"
                aria-label="Porcentaje de descuento"
                aria-invalid={Boolean(errors.percentage)}
                aria-describedby={errors.percentage ? 'promotion-percentage-error' : 'promotion-percentage-hint'}
              />
              {errors.percentage
                ? <small id="promotion-percentage-error" className="field-error">{errors.percentage}</small>
                : <small id="promotion-percentage-hint">Mayor que 0 % y menor que 100 %, hasta dos decimales</small>}
            </Field>
            <Field label="Fecha de inicio" required>
              <input
                type="date"
                value={fields.startDate}
                onChange={(event) => updateField('startDate', event.target.value)}
                aria-label="Fecha de inicio"
                aria-invalid={Boolean(errors.startDate)}
                aria-describedby={errors.startDate ? 'promotion-start-error' : undefined}
              />
              {errors.startDate && <small id="promotion-start-error" className="field-error">{errors.startDate}</small>}
            </Field>
            <Field label="Fecha de finalización" required>
              <input
                type="date"
                value={fields.endDate}
                onChange={(event) => updateField('endDate', event.target.value)}
                aria-label="Fecha de finalización"
                aria-invalid={Boolean(errors.endDate)}
                aria-describedby={errors.endDate ? 'promotion-end-error' : undefined}
              />
              {errors.endDate && <small id="promotion-end-error" className="field-error">{errors.endDate}</small>}
            </Field>
          </div>
        </section>

        {submitError && <p className="promotion-form__error" role="alert">{submitError}</p>}

        <div className="form-actions">
          <button className="button button--primary" type="submit" disabled={saving}>
            {saving ? 'Guardando promoción…' : 'Guardar promoción'}
          </button>
        </div>
      </fieldset>
    </form>
  );
}

function Field({ label, required, children }: {
  label: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <label className="field">
      <span>{label}{required && <b> *</b>}</span>
      {children}
    </label>
  );
}
