import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../../../common/components/toast-context';
import { ClinicalUseForm } from '../components/clinical-use-form';
import { inventoryApi } from '../services/inventory-api';
import type { AvailableClinicalSupply, ClinicalAct, ClinicalSupplyDraft, UsedClinicalSupply } from '../types';
import './inventory-movements.css';

export function ClinicalUsePage() {
  const [acts, setActs] = useState<ClinicalAct[]>([]);
  const [products, setProducts] = useState<AvailableClinicalSupply[]>([]);
  const [selectedActId, setSelectedActId] = useState('');
  const [usedSupplies, setUsedSupplies] = useState<UsedClinicalSupply[]>([]);
  const [usedSuppliesLoading, setUsedSuppliesLoading] = useState(false);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const { showToast } = useToast();

  useEffect(() => {
    let cancelled = false;
    Promise.all([inventoryApi.listClinicalActs(), inventoryApi.listAvailableClinicalSupplies()])
      .then(([loadedActs, loadedProducts]) => {
        if (cancelled) return;
        setActs(loadedActs);
        setProducts(loadedProducts);
        setStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setStatus('error');
      });
    return () => {
      cancelled = true;
    };
  }, [loadAttempt]);

  useEffect(() => {
    if (!selectedActId) {
      setUsedSupplies([]);
      return;
    }

    let cancelled = false;
    setUsedSuppliesLoading(true);
    inventoryApi
      .listUsedClinicalSupplies(selectedActId)
      .then((items) => {
        if (!cancelled) setUsedSupplies(items);
      })
      .catch((cause: unknown) => {
        if (!cancelled) showToast(cause instanceof Error ? cause.message : 'No se pudieron consultar los insumos registrados', 'error');
      })
      .finally(() => {
        if (!cancelled) setUsedSuppliesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedActId, showToast]);

  async function register(draft: ClinicalSupplyDraft) {
    const result = await inventoryApi.registerClinicalSupplies(draft);
    setUsedSupplies((current) => [...current, ...result.items]);
    setProducts((current) =>
      current
        .map((item) => {
          const updated = result.products.find((product) => product.id === item.id);
          return updated ? { ...item, stock: updated.stock } : item;
        })
        .filter(({ stock }) => stock > 0),
    );
    showToast('Insumos registrados correctamente', 'success');
  }

  return (
    <section className="inventory-page inventory-form-page">
      <Link className="back-link" to="/inventory/products">
        ← Volver a productos
      </Link>
      <div className="page-heading">
        <div>
          <span className="eyebrow">Historial clínico · HU-43</span>
          <h2>Registrar insumos utilizados</h2>
          <p>Agrega insumos disponibles a una atención o procedimiento en curso.</p>
        </div>
      </div>
      {status === 'loading' && (
        <div className="empty-state" role="status">
          Cargando atenciones, procedimientos e insumos…
        </div>
      )}
      {status === 'error' && (
        <div className="catalog-card empty-state" role="alert">
          <strong>No se pudieron cargar las atenciones o los insumos disponibles</strong>
          <button
            className="button button--secondary"
            type="button"
            onClick={() => {
              setStatus('loading');
              setLoadAttempt((value) => value + 1);
            }}
          >
            Reintentar
          </button>
        </div>
      )}
      {status === 'ready' && acts.length === 0 && (
        <div className="catalog-card empty-state" role="status">
          No hay atenciones ni procedimientos en curso.
        </div>
      )}
      {status === 'ready' && acts.length > 0 && <ClinicalUseForm acts={acts} products={products} selectedActId={selectedActId} usedSupplies={usedSupplies} usedSuppliesLoading={usedSuppliesLoading} onActChange={setSelectedActId} onSubmit={register} />}
    </section>
  );
}
