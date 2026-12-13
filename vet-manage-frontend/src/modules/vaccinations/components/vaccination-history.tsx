import type { VaccinationChange } from '../types';

type Props = {
  changes: VaccinationChange[];
  state: 'loading' | 'ready' | 'error';
};

const value = (input: string | null) => input ?? '—';

// Historial de cambios en solo lectura (HU-22).
export function VaccinationHistory({ changes, state }: Props) {
  return (
    <section className="vaccination-history" aria-labelledby="vaccination-history-title">
      <h5 id="vaccination-history-title">Historial de cambios</h5>
      {state === 'loading' && <p className="patient-vaccinations__empty">Cargando historial…</p>}
      {state === 'error' && <p className="field-error" role="alert">No se pudo cargar el historial</p>}
      {state === 'ready' && changes.length === 0 && (
        <p className="patient-vaccinations__empty">No hay cambios registrados.</p>
      )}
      {state === 'ready' && changes.length > 0 && (
        <ol className="vaccination-history__list">
          {changes.map((change) => (
            <li key={change.id}>
              <span className="vaccination-history__detail">
                {change.fieldLabel}: &quot;{value(change.previousValue)}&quot; cambia a &quot;{value(change.newValue)}&quot;
              </span>
              <small>{change.changedBy.fullName} · {change.changedAtLabel}</small>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
