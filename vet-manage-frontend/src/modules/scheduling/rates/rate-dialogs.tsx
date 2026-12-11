import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react';
import type { Branch } from '../types';
import { ratesApi, type Rate, type RateMovement, type RateService } from './rates-api';
import { INVALID_RATE_MESSAGE, REQUIRED_RATE_MESSAGE, rateError, rateMoney } from './rate-display';

function RateDialog({ title, description, history, busy, onClose, children }: {
  title: string;
  description?: string;
  history?: boolean;
  busy?: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    const previousFocus = document.activeElement;
    dialog?.showModal();
    return () => {
      dialog?.close();
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className={history ? 'rate-dialog rate-dialog--history' : 'rate-dialog'}
      aria-labelledby={titleId}
      aria-describedby={description ? descriptionId : undefined}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
    >
      <header className="rate-dialog__header">
        <div>
          <h2 id={titleId}>{title}</h2>
          {description && <p id={descriptionId}>{description}</p>}
        </div>
        <button type="button" className="rate-dialog__close" aria-label="Cerrar" onClick={onClose} disabled={busy}>×</button>
      </header>
      {children}
    </dialog>
  );
}

type RateFormValues = { servicioId: string; sucursalId: string; importe: number };
type RateFormErrors = Partial<Record<keyof RateFormValues, string>>;

export function RateFormDialog({ rate, initialBranch, branches, services, onClose, onSaved }: {
  rate: Rate | null;
  initialBranch: string;
  branches: Branch[];
  services: RateService[];
  onClose: () => void;
  onSaved: (rate: Rate) => void;
}) {
  const [branchId, setBranchId] = useState(rate?.sucursalId ?? initialBranch);
  const [serviceId, setServiceId] = useState(rate?.servicioId ?? '');
  const [amount, setAmount] = useState('');
  const [errors, setErrors] = useState<RateFormErrors>({});
  const [problem, setProblem] = useState('');
  const [saving, setSaving] = useState(false);
  const errorId = useId();
  const amountInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (rate) amountInput.current?.focus();
  }, [rate]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const normalized = amount.trim().replace(',', '.');
    const importe = Number(normalized);
    const nextErrors: RateFormErrors = {};
    if (!branchId) nextErrors.sucursalId = 'Seleccione la sucursal';
    if (!serviceId) nextErrors.servicioId = 'Seleccione el servicio';
    if (!/^\d{1,10}(\.\d{1,2})?$/.test(normalized) || importe <= 0) {
      nextErrors.importe = rate && !normalized ? REQUIRED_RATE_MESSAGE : INVALID_RATE_MESSAGE;
    }
    setErrors(nextErrors);
    setProblem('');
    if (Object.keys(nextErrors).length) return;

    setSaving(true);
    try {
      const saved = rate
        ? await ratesApi.update(rate.id, importe)
        : await ratesApi.save({ sucursalId: branchId, servicioId: serviceId, importe });
      onSaved(saved);
    } catch (cause) {
      const message = rateError(cause, 'No se pudo guardar la tarifa');
      if (message === INVALID_RATE_MESSAGE || message === REQUIRED_RATE_MESSAGE || message === 'El nuevo importe es igual al vigente') {
        setErrors({ importe: message });
      } else {
        setProblem(message);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <RateDialog
      title={rate ? 'Cambiar importe' : 'Registrar tarifa'}
      description={rate ? `${rate.servicio.nombre} · ${rate.sucursal.nombre}` : undefined}
      onClose={onClose}
      busy={saving}
    >
      <form className="rate-dialog__form" onSubmit={(event) => void submit(event)} noValidate>
        <div className="rate-dialog__body">
          {rate ? (
            <div className="rate-current">
              <span>Importe vigente</span>
              <strong>{rateMoney(rate.importe)}</strong>
            </div>
          ) : (
            <>
              <label className="field">
                <span id={`${errorId}-branch-label`}>Sucursal</span>
                <select aria-labelledby={`${errorId}-branch-label`} value={branchId} disabled={saving} onChange={(event) => {
                  setBranchId(event.target.value);
                  setErrors((current) => ({ ...current, sucursalId: undefined }));
                }} aria-invalid={Boolean(errors.sucursalId)} aria-describedby={errors.sucursalId ? `${errorId}-branch` : undefined}>
                  <option value="">Seleccione la sucursal</option>
                  {branches.map((branch) => <option key={branch.id} value={branch.id}>{branch.nombre}</option>)}
                </select>
                {errors.sucursalId && <small id={`${errorId}-branch`} className="field-error" role="alert">{errors.sucursalId}</small>}
              </label>
              <label className="field">
                <span id={`${errorId}-service-label`}>Servicio</span>
                <select aria-labelledby={`${errorId}-service-label`} value={serviceId} disabled={saving} onChange={(event) => {
                  setServiceId(event.target.value);
                  setErrors((current) => ({ ...current, servicioId: undefined }));
                }} aria-invalid={Boolean(errors.servicioId)} aria-describedby={errors.servicioId ? `${errorId}-service` : undefined}>
                  <option value="">Seleccione el servicio</option>
                  {services.map((service) => <option key={service.id} value={service.id}>{service.nombre}</option>)}
                </select>
                {errors.servicioId && <small id={`${errorId}-service`} className="field-error" role="alert">{errors.servicioId}</small>}
              </label>
            </>
          )}
          <label className="field">
            <span id={`${errorId}-amount-label`}>{rate ? 'Nuevo importe (USD)' : 'Tarifa USD'}</span>
            <input
              ref={amountInput}
              aria-labelledby={`${errorId}-amount-label`}
              type="text"
              inputMode="decimal"
              disabled={saving}
              value={amount}
              placeholder="0,00"
              onChange={(event) => {
                setAmount(event.target.value);
                setErrors((current) => ({ ...current, importe: undefined }));
              }}
              aria-invalid={Boolean(errors.importe)}
              aria-describedby={errors.importe ? `${errorId}-amount` : undefined}
            />
            {errors.importe && <small id={`${errorId}-amount`} className="field-error" role="alert">{errors.importe}</small>}
          </label>
          {problem && <p className="rate-feedback rate-feedback--error" role="alert">{problem}</p>}
        </div>
        <footer className="rate-dialog__footer">
          <button type="button" className="button button--ghost" onClick={onClose} disabled={saving}>Cancelar</button>
          <button type="submit" className="button button--primary" disabled={saving}>{saving ? 'Guardando…' : 'Guardar'}</button>
        </footer>
      </form>
    </RateDialog>
  );
}

const movementLabels: Record<RateMovement['tipo'], string> = {
  REGISTRO: 'Registro',
  CAMBIO_IMPORTE: 'Cambio de importe',
  INACTIVACION: 'Inactivación',
  REACTIVACION: 'Reactivación',
};
const historyDate = new Intl.DateTimeFormat('es-EC', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'America/Guayaquil',
});

export function RateHistoryDialog({ rate, onClose }: { rate: Rate; onClose: () => void }) {
  const [items, setItems] = useState<RateMovement[] | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    ratesApi.history(rate.id).then((rows) => { if (current) setItems(rows); })
      .catch((cause: unknown) => { if (current) setError(rateError(cause, 'No se pudo cargar el historial')); });
    return () => { current = false; };
  }, [rate.id, attempt]);

  return (
    <RateDialog title="Historial de tarifa" description={`${rate.servicio.nombre} · ${rate.sucursal.nombre}`} history onClose={onClose}>
      <div className="rate-dialog__body">
        <div className="rate-current">
          <div>
            <span>{rate.estado ? 'Importe vigente' : 'Último importe'}</span>
            <strong>{rateMoney(rate.importe)}</strong>
          </div>
          <span className={`rates-status rates-status--${rate.estado ? 'active' : 'inactive'}`}>
            {rate.estado ? 'Activa' : 'Inactiva'}
          </span>
        </div>
        {error ? (
          <div className="rate-history__feedback">
            <p role="alert">{error}</p>
            <button type="button" className="button button--ghost button--small" onClick={() => {
              setError('');
              setAttempt((previous) => previous + 1);
            }}>Reintentar</button>
          </div>
        ) : !items ? (
          <p className="rate-history__feedback" role="status">Cargando historial…</p>
        ) : !items.length ? (
          <p className="rate-history__feedback">Sin movimientos registrados</p>
        ) : (
          <ol className="rate-history">
            {items.map((item) => (
              <li key={item.id} className={`rate-history__item rate-history__item--${item.tipo.toLowerCase()}`}>
                <div className="rate-history__heading">
                  <div>
                    <h3>{movementLabels[item.tipo]}</h3>
                    <time dateTime={item.fechaHora}>{historyDate.format(new Date(item.fechaHora))}</time>
                  </div>
                  {item.vigente && <span className="rates-status rates-status--active">Vigente</span>}
                </div>
                <dl className="rate-history__details">
                  {item.tipo === 'CAMBIO_IMPORTE' ? (
                    <>
                      <div><dt>Importe anterior</dt><dd>{rateMoney(item.importeAnterior)}</dd></div>
                      <div><dt>Nuevo importe</dt><dd>{rateMoney(item.importeNuevo)}</dd></div>
                    </>
                  ) : (
                    <div><dt>Importe</dt><dd>{rateMoney(item.importeNuevo ?? item.importeAnterior)}</dd></div>
                  )}
                  <div><dt>Responsable</dt><dd>{item.responsable ?? 'Responsable no registrado'}</dd></div>
                  {item.hasta && (
                    <div><dt>{item.tipo === 'INACTIVACION' ? 'Inactiva hasta' : 'Vigente hasta'}</dt>
                      <dd><time dateTime={item.hasta}>{historyDate.format(new Date(item.hasta))}</time></dd></div>
                  )}
                </dl>
              </li>
            ))}
          </ol>
        )}
      </div>
      <footer className="rate-dialog__footer">
        <button type="button" className="button button--ghost" onClick={onClose}>Cerrar historial</button>
      </footer>
    </RateDialog>
  );
}
