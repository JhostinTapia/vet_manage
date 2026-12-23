import { useId } from 'react';
import { PHONE_MAX, sanitizePhone, sanitizePhoneCode } from '../form-rules';

type ClientPhoneFieldProps = {
  code: string;
  number: string;
  codeError?: string;
  numberError?: string;
  disabled?: boolean;
  onCodeChange: (value: string) => void;
  onNumberChange: (value: string) => void;
};

// Teléfono del cliente (HU-01 y HU-02): código de país editable (por defecto +593, Ecuador) y número de 7 a 12 dígitos.
export function ClientPhoneField({
  code,
  number,
  codeError,
  numberError,
  disabled = false,
  onCodeChange,
  onNumberChange,
}: ClientPhoneFieldProps) {
  const numberId = useId();
  const error = codeError ?? numberError;

  return (
    <div className="vm-field client-phone-field">
      <label className="vm-field__label" htmlFor={numberId}>
        Teléfono<b className="vm-field__required"> *</b>
      </label>
      <div className="client-phone-field__row">
        <input
          className="client-phone-field__code"
          aria-label="Código de país"
          type="tel"
          inputMode="tel"
          value={code}
          maxLength={4}
          autoComplete="off"
          disabled={disabled}
          aria-invalid={Boolean(codeError)}
          onChange={(event) => onCodeChange(sanitizePhoneCode(event.target.value))}
        />
        <input
          id={numberId}
          className="client-phone-field__number"
          type="tel"
          inputMode="numeric"
          value={number}
          maxLength={PHONE_MAX}
          placeholder="0991234567"
          autoComplete="off"
          disabled={disabled}
          aria-invalid={Boolean(numberError)}
          onChange={(event) => onNumberChange(sanitizePhone(event.target.value))}
        />
      </div>
      {error && <small className="vm-field__error">{error}</small>}
    </div>
  );
}
