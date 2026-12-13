import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckIcon, HomeIcon, IdCardIcon, InfoIcon, MailIcon, PawIcon, ShieldIcon, UserIcon,
} from '../../../common/components/icons';
import { ClientField as Field } from '../components/client-field';
import { ClientPhoneField } from '../components/client-phone-field';
import { useToast } from '../../../common/components/toast-context';
import {
  buildClientInput, DEFAULT_PHONE_CODE, describeApiError, IDENTIFICATION_LABELS, IDENTIFICATION_LENGTH, registrationOutcome,
  validateRegistration,
} from '../form-rules';
import type { FieldErrors, Form } from '../form-rules';
import { clientsApi } from '../services/clients-api';
import { CLIENT_ROLE } from '../types';
import type { AssignableRole, IdentificationType } from '../types';
import './client-register-page.css';

const FALLBACK_ROLE: AssignableRole = {
  name: CLIENT_ROLE,
  displayName: 'Cliente',
  description: 'Dueño del paciente; se asigna automáticamente al registrar.',
};

const emptyForm: Form = {
  identificationType: 'CEDULA', identification: '', firstName: '', lastName: '', email: '',
  phoneCountryCode: DEFAULT_PHONE_CODE, phone: '', address: '',
};

export function ClientRegisterPage() {
  const [form, setForm] = useState<Form>(emptyForm);
  const [errors, setErrors] = useState<FieldErrors>({});
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [role, setRole] = useState<AssignableRole>(FALLBACK_ROLE);
  const [rolesState, setRolesState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    clientsApi.assignableRoles()
      .then((loaded) => {
        if (!active) return;
        setRole(loaded.find((item) => item.name === CLIENT_ROLE) ?? FALLBACK_ROLE);
        setRolesState('ready');
      })
      .catch(() => { if (active) setRolesState('error'); });
    return () => { active = false; };
  }, []);

  function update(field: keyof Form, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  // Al cambiar entre cédula y RUC se limpia el número, porque cambia su longitud y su validación.
  function changeIdentificationType(value: IdentificationType) {
    setForm((current) => ({ ...current, identificationType: value, identification: '' }));
    setErrors((current) => ({ ...current, identificationType: undefined, identification: undefined }));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;

    const validation = validateRegistration(form);
    if (validation.message) {
      setErrors(validation.errors);
      showToast(validation.message, 'error');
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      const client = await clientsApi.register(buildClientInput(form));
      const outcome = registrationOutcome(client);
      showToast(outcome.message, outcome.type);
      navigate('/clients');
    } catch (cause) {
      const failure = describeApiError(cause);
      setErrors(failure.errors);
      showToast(failure.message, 'error');
      setSaving(false);
    }
  }

  return (
    <section className="clients-page">
      <Link className="back-link" to="/clients">← Volver a clientes</Link>
      <div className="page-heading">
        <div>
          <span className="eyebrow">Administración · Clientes</span>
          <h2>Registrar cliente</h2>
          <p>Registre los datos de contacto del cliente; las credenciales se envían al correo registrado.</p>
        </div>
      </div>

      <form className="register-form" onSubmit={submit} noValidate>
        <div className="register-form__grid">
          <div className="register-card">
            <header className="register-card__header">
              <span className="register-card__icon"><UserIcon size={18} /></span>
              <div><h3>Datos del cliente</h3><p>La cédula o el RUC identifican a la persona en todo el sistema.</p></div>
            </header>

            <div className="register-card__fields">
              <Field label="Tipo de identificación" required error={errors.identificationType} icon={<IdCardIcon size={16} />}>
                <select value={form.identificationType} aria-invalid={Boolean(errors.identificationType)}
                  onChange={(event) => changeIdentificationType(event.target.value as IdentificationType)}>
                  <option value="CEDULA">{IDENTIFICATION_LABELS.CEDULA}</option>
                  <option value="RUC">{IDENTIFICATION_LABELS.RUC}</option>
                </select>
              </Field>
              <Field label={`Número de ${IDENTIFICATION_LABELS[form.identificationType]}`} required error={errors.identification} icon={<IdCardIcon size={16} />}>
                <input value={form.identification} inputMode="numeric" maxLength={IDENTIFICATION_LENGTH[form.identificationType]}
                  placeholder={`${IDENTIFICATION_LENGTH[form.identificationType]} dígitos`} autoComplete="off"
                  aria-invalid={Boolean(errors.identification)} onChange={(event) => update('identification', event.target.value.replace(/\D/g, ''))} />
              </Field>
              <Field label="Nombres" required error={errors.firstName} icon={<UserIcon size={16} />}>
                <input value={form.firstName} maxLength={100} placeholder="Nombres completos" aria-invalid={Boolean(errors.firstName)}
                  onChange={(event) => update('firstName', event.target.value)} />
              </Field>
              <Field label="Apellidos" required error={errors.lastName} icon={<UserIcon size={16} />}>
                <input value={form.lastName} maxLength={100} placeholder="Apellidos completos" aria-invalid={Boolean(errors.lastName)}
                  onChange={(event) => update('lastName', event.target.value)} />
              </Field>
              <Field label="Correo electrónico" required error={errors.email} icon={<MailIcon size={16} />}>
                <input type="email" value={form.email} maxLength={255} placeholder="cliente@correo.com" autoComplete="off"
                  aria-invalid={Boolean(errors.email)} onChange={(event) => update('email', event.target.value)} />
              </Field>
              <ClientPhoneField code={form.phoneCountryCode} number={form.phone} codeError={errors.phoneCountryCode} numberError={errors.phone}
                onCodeChange={(value) => update('phoneCountryCode', value)} onNumberChange={(value) => update('phone', value)} />
              <Field className="register-card__full" label="Dirección" required error={errors.address} icon={<HomeIcon size={16} />}>
                <input value={form.address} maxLength={255} placeholder="Dirección del cliente" autoComplete="off"
                  aria-invalid={Boolean(errors.address)} onChange={(event) => update('address', event.target.value)} />
              </Field>
            </div>

            <div className="register-card__note">
              <InfoIcon size={18} />
              <p><strong>Acceso al sistema.</strong> Al guardar se genera una contraseña temporal y se envía a este correo. El cliente deberá cambiarla en su primer ingreso.</p>
            </div>
          </div>

          <div className="register-card">
            <header className="register-card__header">
              <span className="register-card__icon"><ShieldIcon size={18} /></span>
              <div><h3>Roles</h3><p>El cliente recibe únicamente el rol de cliente.</p></div>
              <span className="register-card__count register-card__count--active">1 seleccionado</span>
            </header>

            <fieldset className="role-list">
              <legend className="sr-only">Rol del cliente</legend>
              <div className="role-card role-card--selected role-card--fixed">
                <input className="sr-only" type="checkbox" checked readOnly disabled aria-label={`Rol ${role.displayName}`} />
                <span className="role-card__icon"><PawIcon size={18} /></span>
                <span className="role-card__text"><b>{role.displayName}</b>{role.description && <small>{role.description}</small>}</span>
                <span className="role-card__check" aria-hidden="true"><CheckIcon size={13} /></span>
              </div>
            </fieldset>
            <p className="register-card__hint">
              {rolesState === 'error'
                ? 'No se pudo cargar el detalle del rol; se aplicará la configuración por defecto.'
                : 'Este rol se asigna automáticamente y no se puede modificar.'}
            </p>
          </div>
        </div>

        <div className="register-form__actions">
          <Link className="button button--ghost" to="/clients">Cancelar</Link>
          <button className="button button--primary" type="submit" disabled={saving}>{saving ? 'Guardando…' : 'Guardar cliente'}</button>
        </div>
      </form>
    </section>
  );
}
