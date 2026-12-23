import { useEffect, useRef } from 'react';
import type { AgendaServiceOption } from '../procedures.service';

type Props = {
  services: AgendaServiceOption[];
  value: string | null;
  onChange: (serviceId: string | null) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function ProcedureServiceSelect({
  services,
  value,
  onChange,
  open,
  onOpenChange,
}: Props) {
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

  const selected = services.find((svc) => svc.id === value) ?? null;

  return (
    <div className="proc-row-7-5">
      <div className="proc-field" ref={containerRef}>
        <span id="proc-service-label" className="proc-label">
          Se agenda como
        </span>
        <button
          type="button"
          className="proc-input proc-cb"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-labelledby="proc-service-label"
          onClick={() => onOpenChange(!open)}
        >
          <span className="proc-cb__val" style={{ color: selected ? '#1C2536' : '#5F6B7A' }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
              <path d="M3.5 10h17M8 3v4M16 3v4" />
            </svg>
            {selected ? selected.nombre : 'No se agenda aparte'}
          </span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#5F6B7A" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>

        {open && (
          <div className="proc-popover">
            <div role="listbox" aria-labelledby="proc-service-label" className="proc-popover__list">
              <button
                type="button"
                role="option"
                aria-selected={!selected}
                className={`proc-popover__opt${!selected ? ' proc-popover__opt--selected' : ''}`}
                onClick={() => {
                  onChange(null);
                  onOpenChange(false);
                }}
              >
                <span className="cat-txt" style={{ flex: 1 }}>
                  <span className="cat-nm">No se agenda aparte</span>
                  <span className="cat-sub">Solo se registra dentro de una atención</span>
                </span>
              </button>

              {services.length > 0 && <div className="proc-popover__divider" />}

              {services.map((svc) => {
                const isSelected = svc.id === value;
                return (
                  <button
                    key={svc.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={`proc-popover__opt${isSelected ? ' proc-popover__opt--selected' : ''}`}
                    onClick={() => {
                      onChange(svc.id);
                      onOpenChange(false);
                    }}
                  >
                    <span style={{ flex: 1, fontWeight: 600 }}>{svc.nombre}</span>
                    <span className="cat-sub">hasta {svc.duracionMaximaMin} min</span>
                  </button>
                );
              })}
            </div>
            <div className="proc-popover__foot">
              Los servicios y sus tarifas se administran en Agenda › Servicios.
            </div>
          </div>
        )}
      </div>

      <div className="proc-svc-help">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#3D6CE9" strokeWidth="2" strokeLinecap="round" aria-hidden="true" style={{ flex: 'none', marginTop: 2 }}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5M12 8h.01" />
        </svg>
        <span>
          {selected
            ? `Se podrá elegir al agendar una cita de «${selected.nombre}».`
            : 'No aparece al agendar citas; se registra dentro de una atención.'}
        </span>
      </div>
    </div>
  );
}
