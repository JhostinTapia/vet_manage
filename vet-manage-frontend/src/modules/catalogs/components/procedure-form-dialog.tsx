import { useEffect, useState } from 'react';
import { inventoryApi } from '../../inventory/services/inventory-api';
import type { Product } from '../../inventory/types';
import { formatMoney, pluralize } from '../catalog-tone';
import type { ProcedureType } from '../procedure-types.service';
import type { AgendaServiceOption, RegisterClinicalProcedureDraft } from '../procedures.service';
import { ProcedureServiceSelect } from './procedure-service-select';
import { ProcedureTypeSelect } from './procedure-type-select';

type SupplyDraft = {
  productId: string;
  code: string;
  name: string;
  quantity: number;
};

type Props = {
  open: boolean;
  onClose: () => void;
  types: ProcedureType[];
  procedureCountByType: Record<string, number>;
  agendaServices: AgendaServiceOption[];
  canCreateType: boolean;
  onCreateType: (draft: { name: string; description?: string }) => Promise<ProcedureType>;
  onSubmit: (draft: RegisterClinicalProcedureDraft) => Promise<void>;
  submitting: boolean;
};

function sanitizePriceInput(raw: string): string {
  const normalized = raw.replace(',', '.').replace(/[^0-9.]/g, '');
  const [integer, ...rest] = normalized.split('.');
  if (rest.length === 0) return integer;
  return `${integer}.${rest.join('').slice(0, 2)}`;
}

export function ProcedureFormDialog(props: Props) {
  if (!props.open) return null;
  return <ProcedureFormDialogContent {...props} />;
}

function ProcedureFormDialogContent({
  onClose,
  types,
  procedureCountByType,
  agendaServices,
  canCreateType,
  onCreateType,
  onSubmit,
  submitting,
}: Props) {
  const [procedureTypeId, setProcedureTypeId] = useState('');
  const [servicioId, setServicioId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [prerequisites, setPrerequisites] = useState('');
  const [requiresHospitalization, setRequiresHospitalization] = useState(false);
  const [supplies, setSupplies] = useState<SupplyDraft[]>([]);
  const [supplyQuery, setSupplyQuery] = useState('');
  const [supplyResults, setSupplyResults] = useState<Product[]>([]);
  const [searchingSupplies, setSearchingSupplies] = useState(false);
  const [typeOpen, setTypeOpen] = useState(false);
  const [serviceOpen, setServiceOpen] = useState(false);
  const [inlineTypeOpen, setInlineTypeOpen] = useState(false);
  const [inlineTypeName, setInlineTypeName] = useState('');
  const [inlineTypeDesc, setInlineTypeDesc] = useState('');
  const [inlineTypeError, setInlineTypeError] = useState<string | null>(null);
  const [creatingInlineType, setCreatingInlineType] = useState(false);
  const [tried, setTried] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !submitting) {
        event.preventDefault();
        onClose();
      }
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [submitting, onClose]);

  useEffect(() => {
    const query = supplyQuery.trim();
    if (!query) return;

    let cancelled = false;
    const timeout = window.setTimeout(() => {
      setSearchingSupplies(true);
      inventoryApi
        .listProducts(query)
        .then((result) => {
          if (!cancelled) setSupplyResults(result);
        })
        .catch(() => {
          if (!cancelled) setSupplyResults([]);
        })
        .finally(() => {
          if (!cancelled) setSearchingSupplies(false);
        });
    }, 200);

    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
    };
  }, [supplyQuery]);

  const trimmedPrice = price.trim().replace(',', '.');
  const numericPrice = trimmedPrice === '' ? Number.NaN : Number(trimmedPrice);
  const isPriceFormatValid =
    trimmedPrice !== '' &&
    Number.isFinite(numericPrice) &&
    numericPrice >= 0 &&
    /^\d+(\.\d{1,2})?$/.test(trimmedPrice);

  const typeError = tried && !procedureTypeId ? 'Selecciona un tipo de procedimiento' : null;
  const nameError = tried && !name.trim() ? 'El nombre es obligatorio' : null;
  const priceError = !tried
    ? null
    : !isPriceFormatValid
      ? 'Ingresa un precio válido (máximo 10,000.00)'
      : numericPrice > 10000
        ? 'El precio base no puede exceder 10,000.00'
        : null;

  const selectedType = types.find((t) => t.id === procedureTypeId) ?? null;
  const selectedService = agendaServices.find((s) => s.id === servicioId) ?? null;

  const filteredSupplyResults = supplyResults
    .filter((product) => !supplies.some((item) => item.productId === product.id))
    .slice(0, 6);

  const addSupply = (product: Product) => {
    if (supplies.some((item) => item.productId === product.id)) return;
    setSupplies((current) => [
      ...current,
      { productId: product.id, code: product.code, name: product.name, quantity: 1 },
    ]);
    setSupplyQuery('');
    setSupplyResults([]);
  };

  const updateSupplyQuantity = (productId: string, delta: number) => {
    setSupplies((current) =>
      current.map((item) =>
        item.productId === productId ? { ...item, quantity: Math.max(1, item.quantity + delta) } : item,
      ),
    );
  };

  const removeSupply = (productId: string) => {
    setSupplies((current) => current.filter((item) => item.productId !== productId));
  };

  const handleCreateInlineType = async () => {
    const trimmed = inlineTypeName.trim();
    if (!trimmed) {
      setInlineTypeError('El nombre es obligatorio');
      return;
    }
    if (types.some((t) => t.name.toLowerCase() === trimmed.toLowerCase())) {
      setInlineTypeError('Ya existe un tipo de procedimiento con ese nombre');
      return;
    }

    setCreatingInlineType(true);
    setInlineTypeError(null);
    try {
      const created = await onCreateType({
        name: trimmed,
        description: inlineTypeDesc.trim() || undefined,
      });
      setProcedureTypeId(created.id);
      setInlineTypeOpen(false);
      setInlineTypeName('');
      setInlineTypeDesc('');
    } catch (cause) {
      setInlineTypeError(cause instanceof Error ? cause.message : 'No se pudo registrar el tipo');
    } finally {
      setCreatingInlineType(false);
    }
  };

  const handleSave = async () => {
    setTried(true);
    setSubmitError(null);
    if (!procedureTypeId || !name.trim() || !isPriceFormatValid || numericPrice > 10000) {
      return;
    }

    try {
      await onSubmit({
        procedureTypeId,
        servicioId,
        name: name.trim(),
        description: description.trim() || undefined,
        basePrice: numericPrice,
        prerequisites: prerequisites.trim() || undefined,
        requiresHospitalization,
        supplies: supplies.map(({ productId, quantity }) => ({ productId, quantity })),
      });
    } catch (cause) {
      setSubmitError(cause instanceof Error ? cause.message : 'Error al registrar el procedimiento');
    }
  };

  return (
    <div
      className="proc-modal-backdrop"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="proc-modal-title"
        className="proc-modal vm-scope"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="proc-modal__header">
          <div className="proc-modal__title-wrap">
            <span className="proc-modal__icon">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="5" y="4.5" width="14" height="16.5" rx="2.5" />
                <path d="M9 3h6v3H9zM12 10.5v6M9 13.5h6" />
              </svg>
            </span>
            <div>
              <h2 id="proc-modal-title" className="proc-modal__title">
                Nuevo procedimiento clínico
              </h2>
              <span className="cat-sub" style={{ fontSize: 12.5 }}>
                Se agrega al catálogo como activo.
              </span>
            </div>
          </div>
          <button
            type="button"
            className="vm-panel__close"
            aria-label="Cerrar"
            disabled={submitting}
            onClick={onClose}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <div className="proc-modal__grid">
          <div className="proc-modal__main">
            {submitError && (
              <div className="vm-banner vm-banner--danger" role="alert">
                {submitError}
              </div>
            )}

            <section className="proc-section" aria-labelledby="proc-sec-general">
              <div className="proc-section__head">
                <span className="proc-section__badge" style={{ background: '#EDF2FF', color: '#3D6CE9' }}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M4 6h16M4 12h16M4 18h10" />
                  </svg>
                </span>
                <h3 id="proc-sec-general">Datos generales</h3>
              </div>

              <div className="proc-row-5-7">
                <ProcedureTypeSelect
                  types={types}
                  procedureCountByType={procedureCountByType}
                  value={procedureTypeId}
                  onChange={setProcedureTypeId}
                  error={typeError}
                  canCreate={canCreateType}
                  onStartInlineCreate={(initialName) => {
                    setInlineTypeName(initialName);
                    setInlineTypeDesc('');
                    setInlineTypeError(null);
                    setInlineTypeOpen(true);
                  }}
                  open={typeOpen}
                  onOpenChange={(next) => {
                    setTypeOpen(next);
                    if (next) setServiceOpen(false);
                  }}
                />
                <div className="proc-field">
                  <label className="proc-label" htmlFor="proc-name">
                    Nombre del procedimiento <span className="proc-req">*</span>
                  </label>
                  <input
                    id="proc-name"
                    className={`proc-input${nameError ? ' proc-input--bad' : ''}`}
                    placeholder="Ej.: Limpieza dental con ultrasonido"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                  />
                  {nameError && <div className="proc-err">{nameError}</div>}
                </div>
              </div>

              {inlineTypeOpen && (
                <div className="cat-inline-create">
                  <b style={{ fontSize: 13 }}>Nuevo tipo de procedimiento</b>
                  <div className="proc-row-5-7">
                    <div>
                      <input
                        className={`proc-input${inlineTypeError ? ' proc-input--bad' : ''}`}
                        aria-label="Nombre del nuevo tipo"
                        placeholder="Nombre, ej.: Odontología"
                        value={inlineTypeName}
                        onChange={(event) => {
                          setInlineTypeName(event.target.value);
                          if (inlineTypeError) setInlineTypeError(null);
                        }}
                      />
                      {inlineTypeError && <div className="proc-err">{inlineTypeError}</div>}
                    </div>
                    <input
                      className="proc-input"
                      aria-label="Descripción del nuevo tipo"
                      placeholder="Descripción (opcional)"
                      value={inlineTypeDesc}
                      onChange={(event) => setInlineTypeDesc(event.target.value)}
                    />
                  </div>
                  <div className="cat-inline-create__actions">
                    <button
                      type="button"
                      className="vm-btn vm-btn--secondary vm-btn--sm"
                      disabled={creatingInlineType}
                      onClick={() => {
                        setInlineTypeOpen(false);
                        setInlineTypeError(null);
                      }}
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      className="vm-btn vm-btn--primary vm-btn--sm"
                      disabled={creatingInlineType}
                      onClick={() => void handleCreateInlineType()}
                    >
                      {creatingInlineType ? 'Creando…' : 'Crear y elegir'}
                    </button>
                  </div>
                </div>
              )}

              <div className="proc-field">
                <label className="proc-label" htmlFor="proc-desc">
                  Descripción
                </label>
                <textarea
                  id="proc-desc"
                  className="proc-input"
                  rows={2}
                  placeholder="Qué incluye el procedimiento (opcional)"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                />
              </div>
            </section>

            <section className="proc-section" aria-labelledby="proc-sec-agenda">
              <div className="proc-section__head">
                <span className="proc-section__badge" style={{ background: '#EDF2FF', color: '#3D6CE9' }}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
                    <path d="M3.5 10h17M8 3v4M16 3v4" />
                  </svg>
                </span>
                <h3 id="proc-sec-agenda">Agenda</h3>
              </div>

              <ProcedureServiceSelect
                services={agendaServices}
                value={servicioId}
                onChange={setServicioId}
                open={serviceOpen}
                onOpenChange={(next) => {
                  setServiceOpen(next);
                  if (next) setTypeOpen(false);
                }}
              />
            </section>

            <section className="proc-section" aria-labelledby="proc-sec-price">
              <div className="proc-section__head">
                <span className="proc-section__badge" style={{ background: '#E6F1FF', color: '#2F5FD0' }}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                    <path d="M12 3v18M16.5 7.5c0-1.7-2-3-4.5-3s-4.5 1.3-4.5 3 2 2.6 4.5 3 4.5 1.4 4.5 3.2-2 3-4.5 3-4.5-1.3-4.5-3" />
                  </svg>
                </span>
                <h3 id="proc-sec-price">Precio</h3>
              </div>

              <div className="proc-price-wrap">
                <label className="proc-label" htmlFor="proc-price">
                  Precio base <span className="proc-req">*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <span className="proc-price-prefix">$</span>
                  <input
                    id="proc-price"
                    type="text"
                    inputMode="decimal"
                    className={`proc-input proc-price-input${priceError ? ' proc-input--bad' : ''}`}
                    placeholder="0,00"
                    value={price}
                    onChange={(event) => setPrice(sanitizePriceInput(event.target.value))}
                  />
                </div>
                {priceError && <div className="proc-err">{priceError}</div>}
              </div>
            </section>

            <section className="proc-section" aria-labelledby="proc-sec-prep">
              <div className="proc-section__head">
                <span className="proc-section__badge" style={{ background: '#FFF4DC', color: '#96600F' }}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M9 4h6M10 4v5.5L5.5 18a2 2 0 0 0 1.8 3h9.4a2 2 0 0 0 1.8-3L14 9.5V4" />
                    <path d="M7.5 15h9" />
                  </svg>
                </span>
                <h3 id="proc-sec-prep">Preparación y cuidado del paciente</h3>
              </div>

              <div className="proc-field">
                <label className="proc-label" htmlFor="proc-prereq">
                  Prerrequisitos
                </label>
                <input
                  id="proc-prereq"
                  className="proc-input"
                  placeholder="Ej.: ayuno de 8 horas"
                  value={prerequisites}
                  onChange={(event) => setPrerequisites(event.target.value)}
                />
              </div>

              <div role="radiogroup" aria-labelledby="proc-hosp-label">
                <span id="proc-hosp-label" className="proc-label">
                  Hospitalización
                </span>
                <div className="proc-hosp-grid">
                  <button
                    type="button"
                    role="radio"
                    aria-checked={!requiresHospitalization}
                    className={`proc-hosp-card${!requiresHospitalization ? ' proc-hosp-card--selected' : ''}`}
                    onClick={() => setRequiresHospitalization(false)}
                  >
                    <span className="proc-hosp-card__icon" style={{ background: '#E6F7EF', color: '#1E7A52' }}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M4 11 12 4l8 7v9H4z" />
                        <path d="M10 20v-5h4v5" />
                      </svg>
                    </span>
                    <span className="cat-txt">
                      <span className="cat-nm">No requiere</span>
                      <span className="cat-sub">El paciente vuelve a casa</span>
                    </span>
                    <span className="proc-radio">
                      <span className="proc-radio__dot" />
                    </span>
                  </button>

                  <button
                    type="button"
                    role="radio"
                    aria-checked={requiresHospitalization}
                    className={`proc-hosp-card${requiresHospitalization ? ' proc-hosp-card--selected' : ''}`}
                    onClick={() => setRequiresHospitalization(true)}
                  >
                    <span className="proc-hosp-card__icon" style={{ background: '#EDF2FF', color: '#2F57C8' }}>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M3 18V7M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5" />
                        <circle cx="7" cy="11" r="1.6" />
                      </svg>
                    </span>
                    <span className="cat-txt">
                      <span className="cat-nm">Requiere hospitalización</span>
                      <span className="cat-sub">El paciente queda internado</span>
                    </span>
                    <span className="proc-radio">
                      <span className="proc-radio__dot" />
                    </span>
                  </button>
                </div>
              </div>
            </section>
          </div>

          <div className="proc-modal__aside">
            <section className="proc-section" aria-labelledby="proc-sec-supplies">
              <div className="proc-section__head">
                <span className="proc-section__badge" style={{ background: '#E6F7EF', color: '#1E7A52' }}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M3.5 8 12 3.5 20.5 8v8L12 20.5 3.5 16z" />
                    <path d="M3.5 8 12 12.5 20.5 8M12 12.5v8" />
                  </svg>
                </span>
                <h3 id="proc-sec-supplies" style={{ flex: 1 }}>
                  Insumos indispensables
                </h3>
                <span className="cat-pill-green">{supplies.length}</span>
              </div>

              <div className="proc-field">
                <div className="proc-search-box">
                  <span className="proc-search-box__icon" aria-hidden="true">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                      <circle cx="11" cy="11" r="7" />
                      <path d="m20 20-3.5-3.5" />
                    </svg>
                  </span>
                  <input
                    className="proc-input"
                    aria-label="Buscar producto del inventario"
                    placeholder="Buscar producto del inventario por nombre o código"
                    value={supplyQuery}
                    onChange={(event) => {
                      const next = event.target.value;
                      setSupplyQuery(next);
                      if (!next.trim()) {
                        setSupplyResults([]);
                        setSearchingSupplies(false);
                      }
                    }}
                  />
                </div>

                {supplyQuery.trim() !== '' && (
                  <div role="listbox" aria-label="Productos encontrados" className="proc-popover">
                    {searchingSupplies ? (
                      <div style={{ padding: 10, textAlign: 'center', color: '#5F6B7A', fontSize: 12.5 }}>
                        Buscando productos…
                      </div>
                    ) : filteredSupplyResults.length > 0 ? (
                      filteredSupplyResults.map((product) => {
                        const stockBg = product.stock > 10 ? '#E9F8F1' : product.stock > 0 ? '#FFF4E5' : '#FFF0F0';
                        const stockFg = product.stock > 10 ? '#1E7A52' : product.stock > 0 ? '#96600F' : '#A3333C';
                        return (
                          <button
                            key={product.id}
                            type="button"
                            role="option"
                            aria-selected={false}
                            className="proc-popover__opt"
                            style={{ justifyContent: 'space-between' }}
                            onClick={() => addSupply(product)}
                          >
                            <span className="cat-txt">
                              <span className="cat-nm">{product.name}</span>
                              <span className="cat-sub">{product.code}</span>
                            </span>
                            <span
                              className="cat-pill-neutral"
                              style={{ background: stockBg, color: stockFg }}
                            >
                              {product.stock > 0 ? `Stock ${product.stock}` : 'Sin stock'}
                            </span>
                          </button>
                        );
                      })
                    ) : (
                      <div style={{ padding: 10, textAlign: 'center', color: '#5F6B7A', fontSize: 12.5 }}>
                        Sin productos con ese nombre o código
                      </div>
                    )}
                  </div>
                )}
              </div>

              {supplies.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {supplies.map((item) => (
                    <div key={item.productId} className="cat-item" style={{ padding: '10px 10px 10px 14px' }}>
                      <span className="cat-txt" style={{ flex: 1 }}>
                        <span className="cat-nm">{item.name}</span>
                        <span className="cat-sub">{item.code}</span>
                      </span>
                      <span className="proc-stepper">
                        <button
                          type="button"
                          aria-label={`Menos ${item.name}`}
                          onClick={() => updateSupplyQuantity(item.productId, -1)}
                        >
                          −
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          aria-label={`Más ${item.name}`}
                          onClick={() => updateSupplyQuantity(item.productId, 1)}
                        >
                          +
                        </button>
                      </span>
                      <button
                        type="button"
                        className="vm-panel__close"
                        aria-label={`Quitar ${item.name}`}
                        style={{ border: 0, background: 'transparent', color: '#8A94A3' }}
                        onClick={() => removeSupply(item.productId)}
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                          <path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="proc-supplies-empty">
                  <span className="proc-supplies-empty__icon">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M3.5 8 12 3.5 20.5 8v8L12 20.5 3.5 16z" />
                      <path d="M3.5 8 12 12.5 20.5 8M12 12.5v8" />
                    </svg>
                  </span>
                  <b style={{ color: '#2A3546' }}>Sin insumos</b>
                  <span>Busca un producto para agregarlo</span>
                </div>
              )}
            </section>
          </div>
        </div>

        <div className="proc-modal__footer">
          <div className="proc-modal__summary">
            <span className="cat-pill-outline">{selectedType ? selectedType.name : 'Sin tipo'}</span>
            <span className="cat-pill-outline cat-num">
              {isPriceFormatValid ? formatMoney(numericPrice) : '$ —'}
            </span>
            <span className="cat-pill-outline">
              {selectedService ? `Agenda: ${selectedService.nombre}` : 'Solo en atención'}
            </span>
            <span className="cat-pill-outline">
              {requiresHospitalization ? 'Con hospitalización' : 'Sin hospitalización'}
            </span>
            <span className="cat-pill-outline">
              {pluralize(supplies.length, 'insumo', 'insumos')}
            </span>
          </div>

          <div className="proc-modal__actions">
            <button
              type="button"
              className="vm-btn vm-btn--secondary"
              disabled={submitting}
              onClick={onClose}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="vm-btn vm-btn--primary"
              disabled={submitting}
              onClick={() => void handleSave()}
            >
              {submitting ? 'Guardando…' : 'Guardar procedimiento'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
