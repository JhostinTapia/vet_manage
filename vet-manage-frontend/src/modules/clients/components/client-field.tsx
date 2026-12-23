import type { ReactNode } from 'react';

type ClientFieldProps = {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  className?: string;
  children: ReactNode;
};

// Campo de los formularios de clientes (registro HU-01 y edición HU-02): etiqueta, ayuda y error.
export function ClientField({ label, required, hint, error, className = '', children }: ClientFieldProps) {
  return (
    <label className={`vm-field ${className}`.trim()}>
      <span className="vm-field__label">
        {label}
        {required && <b className="vm-field__required"> *</b>}
      </span>
      {children}
      {hint && !error && <small className="vm-field__hint">{hint}</small>}
      {error && <small className="vm-field__error">{error}</small>}
    </label>
  );
}
