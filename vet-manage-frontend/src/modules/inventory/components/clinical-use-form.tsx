import { useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { formatConsultationDate, validateClinicalSuppliesDraft } from '../schemas/clinical-use';
import type { ClinicalSuppliesFieldErrors, ClinicalSuppliesFormInput } from '../schemas/clinical-use';
import type { AvailableClinicalSupply, ClinicalAct, ClinicalSupplyDraft, UsedClinicalSupply } from '../types';

type Props = {
  acts: ClinicalAct[];
  products: AvailableClinicalSupply[];
  selectedActId: string;
  usedSupplies: UsedClinicalSupply[];
  usedSuppliesLoading: boolean;
  onActChange: (appointmentId: string) => void;
  onSubmit: (draft: ClinicalSupplyDraft) => Promise<void>;
};

const EMPTY_LINE = { productId: '', quantity: '1' };

export function ClinicalUseForm({ acts, products, selectedActId, usedSupplies, usedSuppliesLoading, onActChange, onSubmit }: Props) {
  const [items, setItems] = useState<ClinicalSuppliesFormInput['items']>([{ ...EMPTY_LINE }]);
  const [errors, setErrors] = useState<ClinicalSuppliesFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const selectedAct = acts.find(({ id }) => id === selectedActId);

  function updateLine(index: number, field: 'productId' | 'quantity', value: string) {
    setItems((current) => current.map((item, lineIndex) => (lineIndex === index ? { ...item, [field]: value } : item)));
    setErrors((current) => {
      const lines = [...(current.lines ?? [])];
      lines[index] = { ...lines[index], [field]: undefined };
      return { ...current, lines };
    });
    setFormError(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const validation = validateClinicalSuppliesDraft({
      appointmentId: selectedActId,
      items,
    });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    submitting.current = true;
    setBusy(true);
    setErrors({});
    setFormError(null);
    try {
      await onSubmit(validation.value);
      setItems([{ ...EMPTY_LINE }]);
    } catch (cause) {
      setFormError(cause instanceof Error ? cause.message : 'No se pudieron registrar los insumos utilizados');
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <form className="product-form write-off-form" onSubmit={submit} noValidate aria-label="Registrar insumos utilizados">
      <fieldset disabled={busy} className="write-off-fields">
        <div className="form-section">
          <div className="form-section__heading">
            <span className="section-number">01</span>
            <div>
              <h3>Atención clínica o procedimiento</h3>
              <p>Solo se muestran actos clínicos en curso de pacientes y clientes activos.</p>
            </div>
          </div>
          <div className="form-grid">
            <label className="field form-grid__full">
              <span>
                Atención o procedimiento <b>*</b>
              </span>
              <select aria-label="Atención o procedimiento" value={selectedActId} onChange={(event) => onActChange(event.target.value)} aria-invalid={Boolean(errors.appointmentId)}>
                <option value="">Selecciona una atención o procedimiento</option>
                {acts.map((act) => (
                  <option key={act.id} value={act.id}>
                    {act.kind === 'PROCEDURE' ? `${act.procedureName} · ` : 'Atención clínica · '}
                    Cita N.º {act.number} · {formatConsultationDate(act.date)} · {act.patientName} · {act.veterinarianName}
                  </option>
                ))}
              </select>
              {errors.appointmentId && (
                <small className="field-error" role="alert">
                  {errors.appointmentId}
                </small>
              )}
            </label>
          </div>
        </div>

        <div className="form-section">
          <div className="form-section__heading">
            <span className="section-number">02</span>
            <div>
              <h3>Insumos utilizados</h3>
              <p>Selecciona insumos disponibles en la farmacia e indica sus cantidades.</p>
            </div>
          </div>
          {items.map((item, index) => {
            const lineErrors = errors.lines?.[index];
            return (
              <div className="form-grid clinical-supply-line" key={index}>
                <label className="field">
                  <span>
                    Insumo <b>*</b>
                  </span>
                  <select aria-label={`Insumo ${index + 1}`} value={item.productId} onChange={(event) => updateLine(index, 'productId', event.target.value)} aria-invalid={Boolean(lineErrors?.productId)}>
                    <option value="">Selecciona un insumo</option>
                    {products.map((product) => (
                      <option key={product.id} value={product.id} disabled={items.some((other, otherIndex) => otherIndex !== index && other.productId === product.id)}>
                        {product.name} · Disponible: {product.stock}
                      </option>
                    ))}
                  </select>
                  {lineErrors?.productId && (
                    <small className="field-error" role="alert">
                      {lineErrors.productId}
                    </small>
                  )}
                </label>
                <label className="field">
                  <span>
                    Cantidad <b>*</b>
                  </span>
                  <input aria-label={`Cantidad ${index + 1}`} inputMode="numeric" value={item.quantity} onChange={(event) => updateLine(index, 'quantity', event.target.value)} aria-invalid={Boolean(lineErrors?.quantity)} />
                  {lineErrors?.quantity && (
                    <small className="field-error" role="alert">
                      {lineErrors.quantity}
                    </small>
                  )}
                </label>
                {items.length > 1 && (
                  <button className="button button--ghost" type="button" aria-label={`Quitar insumo ${index + 1}`} onClick={() => setItems((current) => current.filter((_, lineIndex) => lineIndex !== index))}>
                    Quitar
                  </button>
                )}
              </div>
            );
          })}
          {products.length === 0 && <p role="status">El insumo no se encuentra disponible en la farmacia</p>}
          {errors.items && (
            <p className="field-error" role="alert">
              {errors.items}
            </p>
          )}
          <button className="button button--secondary" type="button" onClick={() => setItems((current) => [...current, { ...EMPTY_LINE }])}>
            Añadir otro insumo
          </button>
          {formError && (
            <p className="write-off-error" role="alert">
              {formError}
            </p>
          )}
        </div>

        <div className="form-section">
          <div className="form-section__heading">
            <span className="section-number">03</span>
            <div>
              <h3>Insumos registrados</h3>
              <p>{selectedAct ? `Paciente: ${selectedAct.patientName}` : 'Selecciona una atención para consultar su listado.'}</p>
            </div>
          </div>
          {!selectedActId ? null : usedSuppliesLoading ? (
            <p role="status">Cargando insumos registrados…</p>
          ) : usedSupplies.length === 0 ? (
            <p role="status">Aún no hay insumos registrados para esta atención.</p>
          ) : (
            <div className="product-table-wrap">
              <table className="product-table">
                <thead>
                  <tr>
                    <th>Insumo</th>
                    <th>Cantidad</th>
                    <th>Descripción</th>
                  </tr>
                </thead>
                <tbody>
                  {usedSupplies.map((supply) => (
                    <tr key={supply.id}>
                      <td>{supply.productName}</td>
                      <td>{supply.quantity}</td>
                      <td>{supply.description || 'Sin descripción'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="form-actions">
          <button className="button button--primary" type="submit" disabled={busy || products.length === 0 || !selectedActId}>
            {busy ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
