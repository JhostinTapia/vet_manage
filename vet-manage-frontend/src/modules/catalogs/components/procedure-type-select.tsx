import { useEffect, useRef, useState } from 'react';
import { getCatalogTone, pluralize } from '../catalog-tone';
import type { ProcedureType } from '../procedure-types.service';

type Props = {
  types: ProcedureType[];
  procedureCountByType: Record<string, number>;
  value: string;
  onChange: (typeId: string) => void;
  error?: string | null;
  canCreate: boolean;
  onStartInlineCreate: (initialName: string) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function ProcedureTypeSelect({
  types,
  procedureCountByType,
  value,
  onChange,
  error,
  canCreate,
  onStartInlineCreate,
  open,
  onOpenChange,
}: Props) {
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    function handleOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        onOpenChange(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open, onOpenChange]);

  const activeTypes = types.filter((t) => t.isActive);
  const query = search.trim().toLowerCase();
  const matches = activeTypes.filter((t) => !query || t.name.toLowerCase().includes(query));
  const selected = activeTypes.find((t) => t.id === value) ?? null;
  const exactExists = query !== '' && types.some((t) => t.name.toLowerCase() === query);
  const createLabel =
    query && !exactExists ? `Crear tipo «${search.trim()}»` : 'Nuevo tipo de procedimiento';

  const startInline = () => {
    onStartInlineCreate(search.trim());
    onOpenChange(false);
    setSearch('');
  };

  return (
    <div className="proc-field" ref={containerRef}>
        <span id="proc-type-label" className="proc-label">
          Tipo de procedimiento <span className="proc-req">*</span>
        </span>
        <button
          type="button"
          className={`proc-input proc-cb${error ? ' proc-input--bad' : ''}`}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-labelledby="proc-type-label"
          onClick={() => {
            onOpenChange(!open);
            setSearch('');
          }}
        >
          <span className="proc-cb__val" style={{ color: selected ? '#1C2536' : '#8A94A3' }}>
            <span
              className="proc-dot"
              style={{ background: selected ? getCatalogTone(selected.name, true)[1] : '#CBD3E1' }}
            />
            {selected ? selected.name : 'Selecciona un tipo'}
          </span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#5F6B7A" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>

        {open && (
          <div className="proc-popover">
            <div className="proc-search-box">
              <span className="proc-search-box__icon" aria-hidden="true">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
              </span>
              <input
                className="proc-input"
                aria-label="Buscar tipo"
                placeholder="Buscar tipo"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                autoFocus
              />
            </div>

            <div role="listbox" aria-labelledby="proc-type-label" className="proc-popover__list">
              {matches.map((type) => {
                const isSelected = type.id === value;
                const [, dotColor] = getCatalogTone(type.name, true);
                return (
                  <button
                    key={type.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={`proc-popover__opt${isSelected ? ' proc-popover__opt--selected' : ''}`}
                    onClick={() => {
                      onChange(type.id);
                      onOpenChange(false);
                      setSearch('');
                    }}
                  >
                    <span className="proc-dot" style={{ background: dotColor }} />
                    <span style={{ flex: 1 }}>{type.name}</span>
                    <span className="cat-sub">
                      {pluralize(procedureCountByType[type.id] ?? 0, 'proc.', 'proc.')}
                    </span>
                  </button>
                );
              })}
              {matches.length === 0 && (
                <div style={{ padding: 10, color: '#5F6B7A', textAlign: 'center', fontSize: 12.5 }}>
                  Ningún tipo coincide
                </div>
              )}
            </div>

            {canCreate && (
              <button
                type="button"
                className="proc-popover__opt proc-popover__create"
                onClick={startInline}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
                  <path d="M12 5v14M5 12h14" />
                </svg>
                {createLabel}
              </button>
            )}
          </div>
        )}
        {error && <div className="proc-err">{error}</div>}
      </div>
  );
}
