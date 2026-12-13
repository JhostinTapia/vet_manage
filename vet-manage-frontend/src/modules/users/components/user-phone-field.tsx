import { useId } from 'react';
import { PhoneIcon } from '../../../common/components/icons';
import { PHONE_PLACEHOLDER, sanitizePhone, sanitizePhoneCode, USER_FIELD_LIMITS } from '../form-rules';

type UserPhoneFieldProps = {
  code: string;
  number: string;
  required?: boolean;
  hint?: string;
  error?: string;
  disabled?: boolean;
  placeholder?: string;
  onCodeChange: (value: string) => void;
  onNumberChange: (value: string) => void;
};

// Teléfono del usuario (HU-51 y HU-53): código de país editable (por defecto +593, Ecuador) y número.
export function UserPhoneField({
  code, number, required = false, hint, error, disabled = false, placeholder = PHONE_PLACEHOLDER, onCodeChange, onNumberChange,
}: UserPhoneFieldProps) {
  const numberId = useId();

  return (
    <div className="field user-phone-field">
      <label htmlFor={numberId}>Teléfono{required && <b> *</b>}</label>
      <div className="user-phone-field__row">
        <input className="user-phone-field__code" aria-label="Código de país" type="tel" inputMode="tel" value={code} maxLength={5}
          autoComplete="off" disabled={disabled} aria-invalid={Boolean(error)} onChange={(event) => onCodeChange(sanitizePhoneCode(event.target.value))} />
        <span className="input-icon">
          <PhoneIcon size={16} />
          <input id={numberId} type="tel" inputMode="tel" value={number} maxLength={USER_FIELD_LIMITS.phone} placeholder={placeholder}
            autoComplete="off" disabled={disabled} aria-invalid={Boolean(error)} onChange={(event) => onNumberChange(sanitizePhone(event.target.value))} />
        </span>
      </div>
      {hint && !error && <small>{hint}</small>}
      {error && <small className="field-error">{error}</small>}
    </div>
  );
}
