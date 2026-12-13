import { useId } from 'react';
import { PhoneIcon } from '../../../common/components/icons';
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
export function ClientPhoneField({ code, number, codeError, numberError, disabled = false, onCodeChange, onNumberChange }: ClientPhoneFieldProps) {
  const numberId = useId();
  const error = codeError ?? numberError;

  return (
    <div className="field client-phone-field">
      <label htmlFor={numberId}>Teléfono<b> *</b></label>
      <div className="client-phone-field__row">
        <input className="client-phone-field__code" aria-label="Código de país" type="tel" inputMode="tel" value={code} maxLength={4}
          autoComplete="off" disabled={disabled} aria-invalid={Boolean(codeError)} onChange={(event) => onCodeChange(sanitizePhoneCode(event.target.value))} />
        <span className="input-icon">
          <PhoneIcon size={16} />
          <input id={numberId} type="tel" inputMode="numeric" value={number} maxLength={PHONE_MAX} placeholder="0991234567"
            autoComplete="off" disabled={disabled} aria-invalid={Boolean(numberError)} onChange={(event) => onNumberChange(sanitizePhone(event.target.value))} />
        </span>
      </div>
      {error && <small className="field-error">{error}</small>}
    </div>
  );
}
