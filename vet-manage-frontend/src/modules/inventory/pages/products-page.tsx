import { Fragment, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { inventoryApi } from '../services/inventory-api';
import type { CatalogItem, Product, ProductBatch } from '../types';
import { useToast } from '../../../common/components/toast-context';
import { useAuth } from '../../auth/auth-context';
import './products-page.css';

type ExpandedLotsState =
  | { productId: string; status: 'loading' }
  | { productId: string; status: 'error'; message: string }
  | { productId: string; status: 'ready'; batches: ProductBatch[] };

function lotLoadError(cause: unknown) {
  const error = (cause && typeof cause === 'object' ? cause : {}) as { status?: number; message?: string };
  if (error.status === 401) return 'Tu sesión expiró. Inicia sesión nuevamente para continuar.';
  if (error.status === 403) return error.message || 'No tienes permiso para consultar los lotes.';
  if (cause instanceof TypeError || !error.message) {
    return 'No se pudieron cargar los lotes. Comprueba tu conexión e inténtalo de nuevo.';
  }
  return error.message;
}

export function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [brandId, setBrandId] = useState('');
  const [batchCode, setBatchCode] = useState('');
  const [catalogs, setCatalogs] = useState<{ categories: CatalogItem[]; brands: CatalogItem[] }>({
    categories: [],
    brands: [],
  });
  const [query, setQuery] = useState({ search: '', categoryId: '', brandId: '', batchCode: '' });
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [expandedProductId, setExpandedProductId] = useState<string | null>(null);
  const [expandedLots, setExpandedLots] = useState<ExpandedLotsState | null>(null);
  const lotsRequestVersion = useRef(0);
  const { showToast } = useToast();
  const { hasPermission } = useAuth();
  const canManageProducts = hasPermission('inventory:manage-products');

  useEffect(() => () => { lotsRequestVersion.current += 1; }, []);

  function closeExpandedLots() {
    lotsRequestVersion.current += 1;
    setExpandedProductId(null);
    setExpandedLots(null);
  }

  async function loadProductLots(productId: string) {
    const requestId = ++lotsRequestVersion.current;
    setExpandedProductId(productId);
    setExpandedLots({ productId, status: 'loading' });
    try {
      const detail = await inventoryApi.getProduct(productId);
      if (requestId === lotsRequestVersion.current) {
        setExpandedLots({ productId, status: 'ready', batches: detail.batches });
      }
    } catch (cause) {
      if (requestId === lotsRequestVersion.current) {
        setExpandedLots({ productId, status: 'error', message: lotLoadError(cause) });
      }
    }
  }

  function toggleProductLots(productId: string) {
    if (expandedProductId === productId) {
      closeExpandedLots();
      return;
    }
    void loadProductLots(productId);
  }

  useEffect(() => {
    let cancelled = false;
    Promise.all([inventoryApi.listCategories(), inventoryApi.listBrands()])
      .then(([categories, brands]) => {
        if (!cancelled) setCatalogs({ categories, brands });
      })
      .catch(() => {
        if (!cancelled) showToast('No se pudieron cargar las categorías y marcas.', 'error');
      });
    return () => {
      cancelled = true;
    };
  }, [showToast]);

  useEffect(() => {
    let cancelled = false;
    inventoryApi.listProducts(query.search, {
      categoryId: query.categoryId,
      brandId: query.brandId,
      batchCode: query.batchCode,
    }).then((loadedProducts) => {
      if (!cancelled) {
        setProducts(loadedProducts);
        setStatus('ready');
      }
    }).catch((cause) => {
      if (!cancelled) {
        setStatus('error');
        showToast(cause instanceof Error ? cause.message : 'No se pudo cargar el catálogo.', 'error');
      }
    });
    return () => {
      cancelled = true;
    };
  }, [query, showToast]);

  return (
    <section className="inventory-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Inventario</span>
          <h2>Productos</h2>
          <p>Administra el catálogo que utilizarás en tus entradas de inventario.</p>
        </div>
        {canManageProducts && (
          <Link className="button button--primary" to="/inventory/products/new">
            ＋ Nuevo producto
          </Link>
        )}
      </div>
      <form
        className="catalog-toolbar product-search-toolbar"
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          closeExpandedLots();
          setStatus('loading');
          setQuery({ search: search.trim(), categoryId, brandId, batchCode: batchCode.trim() });
        }}
      >
        <label className="search-field">
          <span aria-hidden="true">⌕</span>
          <input
            aria-label="Buscar productos"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Código, nombre, categoría, marca o precio"
          />
        </label>
        <label className="field">
          <span>Categoría</span>
          <select
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
          >
            <option value="">Todas las categorías</option>
            {catalogs.categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Marca</span>
          <select
            value={brandId}
            onChange={(event) => setBrandId(event.target.value)}
          >
            <option value="">Todas las marcas</option>
            {catalogs.brands.map((brand) => (
              <option key={brand.id} value={brand.id}>{brand.name}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Código de lote</span>
          <input
            value={batchCode}
            onChange={(event) => setBatchCode(event.target.value)}
            maxLength={50}
            placeholder="Ej. L-2026-001"
          />
        </label>
        <button className="button button--secondary" type="submit">Buscar</button>
        <button
          className="button button--ghost"
          type="button"
          onClick={() => {
            closeExpandedLots();
            setSearch('');
            setCategoryId('');
            setBrandId('');
            setBatchCode('');
            setStatus('loading');
            setQuery({ search: '', categoryId: '', brandId: '', batchCode: '' });
          }}
        >
          Limpiar filtros
        </button>
      </form>
      <div className="catalog-card">
        {status === 'loading' && (
          <div className="empty-state" role="status">Cargando catálogo…</div>
        )}
        {status === 'error' && (
          <div className="empty-state" role="alert">No se pudo cargar el catálogo.</div>
        )}
        {status === 'ready' && products.length === 0 && (
          <div className="empty-state" role="status">
            {query.search || query.categoryId || query.brandId || query.batchCode ? (
              <>
                <strong>No se encontraron productos</strong>
                <span>Prueba con otro código, nombre, categoría, marca, lote o precio.</span>
              </>
            ) : (
              <>
                <strong>No hay productos todavía</strong>
                <span>{canManageProducts ? 'Registra el primero para comenzar tu catálogo.' : 'No hay productos disponibles para consultar.'}</span>
                {canManageProducts && (
                  <Link className="button button--primary" to="/inventory/products/new">
                    Registrar producto
                  </Link>
                )}
              </>
            )}
          </div>
        )}
        {status === 'ready' && products.length > 0 && (
          <div className="product-table-wrap">
            <table className="product-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Producto</th>
                  <th>Categoría</th>
                  <th>Marca</th>
                  <th>Precio unitario</th>
                  <th>Existencias</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => {
                  const isExpanded = expandedProductId === product.id;
                  const lotsState = expandedLots?.productId === product.id ? expandedLots : null;
                  const panelId = `product-lots-${product.id}`;
                  return (
                    <Fragment key={product.id}>
                      <tr>
                        <td>
                          <button
                            className="product-code-link"
                            type="button"
                            aria-label={`${isExpanded ? 'Ocultar' : 'Mostrar'} lotes de ${product.code}`}
                            aria-expanded={isExpanded}
                            aria-controls={isExpanded ? panelId : undefined}
                            onClick={() => toggleProductLots(product.id)}
                          >
                            <span className="code-pill">{product.code}</span>
                          </button>
                        </td>
                        <td>
                          <strong>{product.name}</strong>
                          {product.description && <small>{product.description}</small>}
                        </td>
                        <td>{product.category.name}</td>
                        <td>{product.brand.name}</td>
                        <td className="price-cell">${Number(product.unitPrice).toFixed(2)}</td>
                        <td className="price-cell">{product.stock}</td>
                        <td>
                          <div className="product-actions">
                            <Link
                              className="button button--secondary button--small"
                              to={`/inventory/products/${product.id}`}
                            >
                              Consultar
                            </Link>
                            {canManageProducts && (
                              <Link
                                className="button button--ghost button--small"
                                to={`/inventory/products/${product.id}/edit`}
                              >
                                Editar
                              </Link>
                            )}
                          </div>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr className="product-lots-row">
                          <td colSpan={7}>
                            <section id={panelId} className="product-lots-panel" aria-labelledby={`${panelId}-title`}>
                              <div className="product-lots-panel__heading">
                                <h3 id={`${panelId}-title`}>Lotes de {product.name}</h3>
                                <button
                                  className="button button--ghost button--small"
                                  type="button"
                                  onClick={closeExpandedLots}
                                  aria-label={`Cerrar lotes de ${product.code}`}
                                >
                                  Cerrar
                                </button>
                              </div>
                              {lotsState?.status === 'loading' && (
                                <p className="product-detail-empty" role="status">Cargando lotes…</p>
                              )}
                              {lotsState?.status === 'error' && (
                                <div className="product-lots-error" role="alert">
                                  <span>{lotsState.message}</span>
                                  <button className="button button--ghost button--small" type="button" onClick={() => void loadProductLots(product.id)}>
                                    Reintentar
                                  </button>
                                </div>
                              )}
                              {lotsState?.status === 'ready' && lotsState.batches.length === 0 && (
                                <p className="product-detail-empty" role="status">Este producto no tiene lotes registrados</p>
                              )}
                              {lotsState?.status === 'ready' && lotsState.batches.length > 0 && (
                                <div className="product-lots-list" aria-label={`Lotes de ${product.name}`}>
                                  {lotsState.batches.map((batch) => (
                                    <div className="product-lot-item" key={batch.id}>
                                      <div className="product-lot-item__details">
                                        <span className="code-pill">{batch.code}</span>
                                        <span>Caducidad: <time dateTime={batch.expirationDate}>{batch.expirationDate}</time></span>
                                        <span>Disponibles: {batch.availableQuantity}</span>
                                      </div>
                                      <Link className="button button--ghost button--small" to={`/inventory/batches/${batch.id}`}>
                                        Ver lote
                                      </Link>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </section>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
