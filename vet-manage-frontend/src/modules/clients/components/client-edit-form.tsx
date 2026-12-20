import { useState, type FormEvent } from 'react';
import { InfoIcon } from '../../../common/components/icons';
import {
  buildClientUpdateInput,
  describeApiError,
  EMAIL_LOCKED_HINT,
  IDENTIFICATION_LABELS,
  isEmailLocked,
  toEditForm,
  validateClientUpdate,
} from '../form-rules';
import type { EditForm, FieldErrors } from '../form-rules';
import type { ClientListItem, UpdateClientInput } from '../types';
import { ClientField as Field } from './client-field';
import { ClientPhoneField } from './client-phone-field';

type ClientEditFormProps = {
  client: ClientListItem;
  formId: string;
  onSubmit: (input: UpdateClientInput) => Promise<void>;
  onSavingChange?: (saving: boolean) => void;
};

// Formulario reutilizable de edición del cliente (HU-02). El tipo y el número de identificación son solo lectura.
export function ClientEditForm({ client, formId, onSubmit, onSavingChange }: ClientEditFormProps) {
  const [form, setForm] = useState<EditForm>(() => toEditForm(client));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const emailLocked = isEmailLocked(client);

  function setSavingState(next: boolean) {
    setSaving(next);
    onSavingChange?.(next);
  }

  function update(field: keyof EditForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const validation = validateClientUpdate(form);
    if (validation.message) {
      setErrors(validation.errors);
      setMessage(validation.message);
      return;
    }

    setErrors({});
    setMessage(null);
    setSavingState(true);
    try {
      await onSubmit(buildClientUpdateInput(form));
    } catch (cause) {
      const failure = describeApiError(cause);
      setErrors(failure.errors);
      setMessage(failure.message);
      setSavingState(false);
    }
  }

  return (
    <form id={formId} className="client-edit-form" onSubmit={submit} noValidate>
      <div className="client-edit-form__grid">
        <Field label="Tipo de identificación" hint="No se puede modificar">
          <input value={IDENTIFICATION_LABELS[client.identificationType]} disabled readOnly />
        </Field>
        <Field label="Número de identificación" hint="No se puede modificar">
          <input value={client.identification} disabled readOnly />
        </Field>
      </div>

      <div className="client-edit-form__grid">
        <Field label="Nombres" required error={errors.firstName}>
          <input
            value={form.firstName}
            maxLength={100}
            disabled={saving}
            aria-invalid={Boolean(errors.firstName)}
            onChange={(event) => update('firstName', event.target.value)}
          />
        </Field>
        <Field label="Apellidos" required error={errors.lastName}>
          <input
            value={form.lastName}
            maxLength={100}
            disabled={saving}
            aria-invalid={Boolean(errors.lastName)}
            onChange={(event) => update('lastName', event.target.value)}
          />
        </Field>
      </div>

      <Field
        label="Correo electrónico"
        required
        error={errors.email}
        hint={emailLocked ? EMAIL_LOCKED_HINT : undefined}
      >
        <input
          type="email"
          value={form.email}
          maxLength={255}
          autoComplete="off"
          disabled={saving || emailLocked}
          readOnly={emailLocked}
          aria-invalid={Boolean(errors.email)}
          onChange={(event) => update('email', event.target.value)}
        />
      </Field>

      <ClientPhoneField
        code={form.phoneCountryCode}
        number={form.phone}
        codeError={errors.phoneCountryCode}
        numberError={errors.phone}
        disabled={saving}
        onCodeChange={(value) => update('phoneCountryCode', value)}
        onNumberChange={(value) => update('phone', value)}
      />

      <Field label="Dirección" required error={errors.address}>
        <input
          value={form.address}
          maxLength={255}
          autoComplete="off"
          disabled={saving}
          aria-invalid={Boolean(errors.address)}
          onChange={(event) => update('address', event.target.value)}
        />
      </Field>

      {!emailLocked && (
        <p className="client-edit-form__note">
          <InfoIcon size={16} />
          <span>El correo también es el que el cliente usa para iniciar sesión.</span>
        </p>
      )}

      {message && (
        <div className="clients-alert" role="alert">
          {message}
        </div>
      )}
    </form>
  );
}
