import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useToast } from '../../../common/components/toast-context';
import { useAuth } from '../../auth/auth-context';
import { PromotionForm } from '../components/promotion-form';
import type { PromotionBatchInfo } from '../components/promotion-form';
import { inventoryApi } from '../services/inventory-api';
import type { BatchDetail, Product, ProductDetail, Promotion, PromotionDraft } from '../types';
import type { PromotionProductState, PromotionProductsState } from '../components/promotion-form';
import './promotion-create-page.css';

const SUCCESS_MESSAGE = 'Promoción registrada correctamente';

type HistoryState = 'idle' | 'loading' | 'error' | 'ready';

function requestError(cause: unknown, fallback: string) {
  const error = (cause && typeof cause === 'object' ? cause : {}) as { status?: number; message?: string };
  if (error.status === 404) return 'No se encontró el lote indicado. Selecciona otro lote.';
  if (error.status === 401) return 'Tu sesión expiró. Inicia sesión nuevamente para continuar.';
  if (error.status === 403) return error.message || 'No tienes permiso para consultar estos datos.';
  if (cause instanceof TypeError || !error.message) return 'No se pudo conectar con el servidor. Comprueba tu conexión e inténtalo de nuevo.';
  return error.message || fallback;
}

export function PromotionCreatePage() {
  const [searchParams] = useSearchParams();
  const preselectedBatchId = searchParams.get('batchId')?.trim() ?? '';
  const { hasPermission } = useAuth();
  const { showToast } = useToast();
  const canReadPromotions = hasPermission('inventory:read');

  const [products, setProducts] = useState<Product[]>([]);
  const [productsState, setProductsState] = useState<PromotionProductsState>('loading');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<ProductDetail | null>(null);
  const [productState, setProductState] = useState<PromotionProductState>(() => preselectedBatchId ? 'loading' : 'idle');
  const [selectedBatchId, setSelectedBatchId] = useState('');
  const [preselectedBatch, setPreselectedBatch] = useState<BatchDetail | null>(null);
  const [productLoadError, setProductLoadError] = useState('');
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [historyState, setHistoryState] = useState<HistoryState>('idle');
  const [historyError, setHistoryError] = useState('');

  const productsRequest = useRef(0);
  const productRequest = useRef(0);
  const historyRequest = useRef(0);

  const loadProducts = useCallback(async () => {
    const requestId = ++productsRequest.current;
    try {
      const loaded = await inventoryApi.listProducts('');
      if (requestId !== productsRequest.current) return;
      setProducts(loaded);
      setProductsState('ready');
    } catch {
      if (requestId !== productsRequest.current) return;
      setProductsState('error');
    }
  }, []);

  const loadProduct = useCallback(async (productId: string) => {
    const requestId = ++productRequest.current;
    setSelectedProductId(productId);
    setSelectedProduct(null);
    setSelectedBatchId('');
    setPreselectedBatch(null);
    setProductLoadError('');
    setProductState(productId ? 'loading' : 'idle');
    setHistoryState('idle');
    setPromotions([]);
    if (!productId) return;

    try {
      const loaded = await inventoryApi.getProduct(productId);
      if (requestId !== productRequest.current) return;
      setSelectedProduct(loaded);
      setProductState('ready');
    } catch (cause) {
      if (requestId !== productRequest.current) return;
      setProductLoadError(requestError(cause, 'No se pudo cargar el producto.'));
      setProductState('error');
    }
  }, []);

  const loadPreselectedBatch = useCallback(async (batchId: string) => {
    const requestId = ++productRequest.current;
    try {
      const batch = await inventoryApi.getBatch(batchId);
      if (requestId !== productRequest.current) return;
      setPreselectedBatch(batch);
      setSelectedProductId(batch.productId);
      setSelectedBatchId(batch.id);
      setProductLoadError('');
      setHistoryState(canReadPromotions ? 'loading' : 'idle');
      setHistoryError('');
      setPromotions([]);

      const product = await inventoryApi.getProduct(batch.productId);
      if (requestId !== productRequest.current) return;
      setSelectedProduct(product);
      setProductState('ready');
    } catch (cause) {
      if (requestId !== productRequest.current) return;
      setProductLoadError(requestError(cause, 'No se pudo cargar el lote seleccionado.'));
      setProductState('error');
    }
  }, [canReadPromotions]);

  const loadPromotions = useCallback(async (batchId: string) => {
    const requestId = ++historyRequest.current;
    if (!batchId || !canReadPromotions) return;
    try {
      const loaded = await inventoryApi.listBatchPromotions(batchId);
      if (requestId !== historyRequest.current) return;
      setPromotions(loaded);
      setHistoryState('ready');
    } catch (cause) {
      if (requestId !== historyRequest.current) return;
      setHistoryError(requestError(cause, 'No se pudieron consultar las promociones del lote.'));
      setHistoryState('error');
    }
  }, [canReadPromotions]);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) void loadProducts();
    });
    return () => {
      active = false;
      productsRequest.current += 1;
    };
  }, [loadProducts]);

  useEffect(() => {
    let active = true;
    if (preselectedBatchId) {
      queueMicrotask(() => {
        if (active) void loadPreselectedBatch(preselectedBatchId);
      });
    }
    return () => {
      active = false;
      productRequest.current += 1;
    };
  }, [loadPreselectedBatch, preselectedBatchId]);

  useEffect(() => {
    let active = true;
    if (selectedBatchId && canReadPromotions) {
      queueMicrotask(() => {
        if (active) void loadPromotions(selectedBatchId);
      });
    }
    return () => {
      active = false;
      historyRequest.current += 1;
    };
  }, [canReadPromotions, loadPromotions, selectedBatchId]);

  const batchFromProduct = selectedProduct?.batches.find(({ id }) => id === selectedBatchId);
  const selectedBatch: PromotionBatchInfo | null = batchFromProduct
    ? {
      id: batchFromProduct.id,
      code: batchFromProduct.code,
      expirationDate: batchFromProduct.expirationDate,
      availableQuantity: batchFromProduct.availableQuantity,
    }
    : preselectedBatch?.id === selectedBatchId
      ? {
        id: preselectedBatch.id,
        code: preselectedBatch.code,
        expirationDate: preselectedBatch.expirationDate,
        availableQuantity: preselectedBatch.availableQuantity,
      }
      : null;

  function retryProduct() {
    if (preselectedBatchId && selectedBatchId === preselectedBatchId) {
      setSelectedProductId('');
      setSelectedProduct(null);
      setSelectedBatchId('');
      setPreselectedBatch(null);
      setProductLoadError('');
      setProductState('loading');
      setHistoryState('idle');
      void loadPreselectedBatch(preselectedBatchId);
    } else if (selectedProductId) {
      void loadProduct(selectedProductId);
    } else if (preselectedBatchId && productState === 'error') {
      setProductLoadError('');
      setProductState('loading');
      void loadPreselectedBatch(preselectedBatchId);
    }
  }

  async function createPromotion(draft: PromotionDraft) {
    await inventoryApi.createPromotion(draft);
    showToast(SUCCESS_MESSAGE, 'success');
    if (canReadPromotions) {
      setHistoryState('loading');
      setHistoryError('');
      await loadPromotions(draft.batchId);
    }
  }

  return (
    <section className="inventory-page inventory-form-page promotion-create-page">
      <Link className="back-link" to={selectedProductId ? `/inventory/products/${selectedProductId}` : '/inventory/products'}>
        ← Volver a productos
      </Link>
      <div className="page-heading">
        <div>
          <span className="eyebrow">Inventario · Promociones</span>
          <h2>Configurar promoción</h2>
          <p>Configura el descuento y la vigencia para un lote próximo a caducar.</p>
        </div>
      </div>

      <PromotionForm
        products={products}
        productsState={productsState}
        selectedProductId={selectedProductId}
        selectedProduct={selectedProduct}
        productState={productState}
        productLoadError={productLoadError}
        selectedBatchId={selectedBatchId}
        selectedBatch={selectedBatch}
        onProductChange={(productId) => void loadProduct(productId)}
        onBatchChange={(batchId) => {
          setPreselectedBatch(null);
          setPromotions([]);
          setHistoryError('');
          setHistoryState(batchId && canReadPromotions ? 'loading' : 'idle');
          setSelectedBatchId(batchId);
        }}
        onRetryProducts={() => {
          setProductsState('loading');
          void loadProducts();
        }}
        onRetryProduct={retryProduct}
        onSubmit={createPromotion}
      />

      {canReadPromotions && selectedBatchId && (
        <section className="catalog-card promotion-history" aria-labelledby="promotion-history-title">
          <div className="catalog-card__heading">
            <div>
              <span className="eyebrow">Lote {selectedBatch?.code ?? ''}</span>
              <h3 id="promotion-history-title">Promociones registradas</h3>
            </div>
            {historyState !== 'loading' && (
              <button className="button button--secondary button--small" type="button" onClick={() => {
                setHistoryState('loading');
                setHistoryError('');
                void loadPromotions(selectedBatchId);
              }}>
                Actualizar
              </button>
            )}
          </div>
          {historyState === 'loading' && <p className="product-detail-empty" role="status">Cargando promociones…</p>}
          {historyState === 'error' && (
            <div className="promotion-history__error" role="alert">
              <span>{historyError}</span>
              <button className="button button--ghost button--small" type="button" onClick={() => {
                setHistoryState('loading');
                setHistoryError('');
                void loadPromotions(selectedBatchId);
              }}>Reintentar</button>
            </div>
          )}
          {historyState === 'ready' && promotions.length === 0 && (
            <p className="product-detail-empty" role="status">Este lote no tiene promociones registradas.</p>
          )}
          {historyState === 'ready' && promotions.length > 0 && (
            <div className="product-table-wrap">
              <table className="product-table promotion-history__table" aria-label="Promociones registradas para el lote">
                <thead><tr><th scope="col">Descuento</th><th scope="col">Inicio</th><th scope="col">Finalización</th><th scope="col">Precio de referencia</th></tr></thead>
                <tbody>
                  {promotions.map((promotion) => (
                    <tr key={promotion.id}>
                      <td>{promotion.percentage} %</td>
                      <td><time dateTime={promotion.startDate}>{promotion.startDate}</time></td>
                      <td><time dateTime={promotion.endDate}>{promotion.endDate}</time></td>
                      <td>${Number(promotion.promotionalPrice).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </section>
  );
}
