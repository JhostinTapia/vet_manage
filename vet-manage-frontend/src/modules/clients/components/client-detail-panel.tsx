import { useEffect, useId, useState } from 'react';
import {
  CalendarIcon,
  CheckIcon,
  HomeIcon,
  IdCardIcon,
  InfoIcon,
  MailIcon,
  PawIcon,
  PhoneIcon,
} from '../../../common/components/icons';
import { Avatar, SidePanel } from '../../../common/ui';
import { formatPhone, IDENTIFICATION_LABELS } from '../form-rules';
import { clientsApi } from '../services/clients-api';
import type { ClientListItem, ClientPet, UpdateClientInput } from '../types';
import { ClientEditForm } from './client-edit-form';
import { ClientStatusTag } from './client-status-tag';

export type ClientDetailPermissions = {
  canUpdate: boolean;
  canInactivate: boolean;
  canActivate: boolean;
  canDeactivate: boolean;
};

type ClientDetailPanelProps = {
  client: ClientListItem | null;
  permissions: ClientDetailPermissions;
  onEdit: (clientId: string, input: UpdateClientInput) => Promise<void>;
  onStatusChange: (client: ClientListItem, targetStatus: 'ACTIVE' | 'INACTIVE') => void;
  onDeactivate: (client: ClientListItem) => void;
  onClose: () => void;
};

function EditActionIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
}

function InactivateActionIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9v6M14.5 9v6" />
    </svg>
  );
}

function ActivateActionIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="m8.5 12.2 2.4 2.4 4.8-5" />
    </svg>
  );
}

function DeactivateActionIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="M19 6l-1 14H6L5 6" />
      <line x1="10" y1="11" x2="10" y2="17" />
      <line x1="14" y1="11" x2="14" y2="17" />
    </svg>
  );
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('es-EC', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

type PetsState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; items: ClientPet[] };

export function ClientDetailPanel(props: ClientDetailPanelProps) {
  if (!props.client) return null;
  return <ClientDetailPanelContent key={props.client.id} {...props} client={props.client} />;
}

function ClientDetailPanelContent({
  client,
  permissions,
  onEdit,
  onStatusChange,
  onDeactivate,
  onClose,
}: Omit<ClientDetailPanelProps, 'client'> & { client: ClientListItem }) {
  const editFormId = useId();
  const [mode, setMode] = useState<'view' | 'edit'>('view');
  const [savingEdit, setSavingEdit] = useState(false);
  const [petsState, setPetsState] = useState<PetsState>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;

    clientsApi
      .pets(client.id)
      .then((loaded) => {
        if (!cancelled) setPetsState({ status: 'ready', items: loaded });
      })
      .catch((cause: unknown) => {
        if (!cancelled) {
          setPetsState({
            status: 'error',
            message: cause instanceof Error ? cause.message : 'No se pudieron cargar las mascotas.',
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [client.id]);

  const fullName = `${client.firstName} ${client.lastName}`;
  const isDeactivated = client.status === 'DEACTIVATED';
  const canEdit = permissions.canUpdate && !isDeactivated;
  const canInactivate = permissions.canInactivate && client.status === 'ACTIVE';
  const canActivate = permissions.canActivate && client.status === 'INACTIVE';
  const canDeactivate = permissions.canDeactivate && !isDeactivated;
  const hasViewActions = canEdit || canInactivate || canActivate || canDeactivate;

  async function handleSaveEdit(input: UpdateClientInput) {
    await onEdit(client.id, input);
    setSavingEdit(false);
    setMode('view');
  }

  const header = (
    <div className="client-panel__header-main">
      <div className="client-panel__avatar-ring">
        <Avatar name={fullName} size="lg" muted={isDeactivated} />
      </div>
      <div className="client-panel__identity">
        <span className="client-panel__eyebrow">
          {mode === 'edit' ? 'Editando cliente' : 'Ficha del cliente'}
        </span>
        <h2 className="client-panel__name">{fullName}</h2>
        <div className="client-panel__meta">
          <ClientStatusTag status={client.status} />
          <span className="client-panel__doc">
            {IDENTIFICATION_LABELS[client.identificationType]} · {client.identification}
          </span>
        </div>
      </div>
    </div>
  );

  const footer = mode === 'edit' ? (
    <div className="client-panel__footer-edit">
      <button
        type="button"
        className="vm-btn vm-btn--secondary"
        disabled={savingEdit}
        onClick={() => setMode('view')}
      >
        Cancelar
      </button>
      <button
        type="submit"
        form={editFormId}
        className="vm-btn vm-btn--primary"
        disabled={savingEdit}
      >
        <CheckIcon size={15} />
        {savingEdit ? 'Guardando…' : 'Guardar Cambios'}
      </button>
    </div>
  ) : hasViewActions ? (
    <div className="client-panel__footer-actions">
      {canEdit && (
        <button
          type="button"
          className="vm-btn client-panel__btn-edit"
          onClick={() => setMode('edit')}
        >
          <EditActionIcon />
          Editar
        </button>
      )}
      {canInactivate && (
        <button
          type="button"
          className="vm-btn client-panel__btn-inactivate"
          onClick={() => onStatusChange(client, 'INACTIVE')}
        >
          <InactivateActionIcon />
          Inactivar
        </button>
      )}
      {canActivate && (
        <button
          type="button"
          className="vm-btn vm-btn--primary"
          onClick={() => onStatusChange(client, 'ACTIVE')}
        >
          <ActivateActionIcon />
          Activar
        </button>
      )}
      {canDeactivate && (
        <button
          type="button"
          className="vm-btn vm-btn--danger"
          onClick={() => onDeactivate(client)}
        >
          <DeactivateActionIcon />
          Dar de baja
        </button>
      )}
    </div>
  ) : undefined;

  return (
    <SidePanel
      open
      onClose={onClose}
      ariaLabel={`Detalle de ${fullName}`}
      closeDisabled={savingEdit}
      header={header}
      footer={footer}
    >
      {isDeactivated && (
        <div className="client-panel__deactivation-card">
          <div className="client-panel__deactivation-title">
            <InfoIcon size={16} />
            <span>Cliente dado de baja</span>
          </div>
          <dl className="client-panel__deactivation" aria-label="Datos de la baja">
            <div>
              <dt>Dado de baja</dt>
              <dd>{formatDate(client.deactivatedAt)}</dd>
            </div>
            <div>
              <dt>Responsable</dt>
              <dd>{client.deactivatedBy ?? '—'}</dd>
            </div>
            <div>
              <dt>Motivo</dt>
              <dd>{client.deactivationReason ?? '—'}</dd>
            </div>
          </dl>
        </div>
      )}

      {mode === 'edit' ? (
        <ClientEditForm
          key={client.id}
          client={client}
          formId={editFormId}
          onSubmit={handleSaveEdit}
          onSavingChange={setSavingEdit}
        />
      ) : (
        <section className="client-panel__section" aria-label="Información de contacto">
          <h3 className="client-panel__section-title">Información de contacto</h3>
          <dl className="client-panel__info-card">
            <div className="client-panel__info-row">
              <span className="client-panel__info-icon"><IdCardIcon size={16} /></span>
              <div className="client-panel__info-copy">
                <dt>{IDENTIFICATION_LABELS[client.identificationType]}</dt>
                <dd className="vm-table__num">{client.identification}</dd>
              </div>
            </div>
            <div className="client-panel__info-row">
              <span className="client-panel__info-icon"><MailIcon size={16} /></span>
              <div className="client-panel__info-copy">
                <dt>Correo</dt>
                <dd>{client.email}</dd>
              </div>
            </div>
            <div className="client-panel__info-row">
              <span className="client-panel__info-icon"><PhoneIcon size={16} /></span>
              <div className="client-panel__info-copy">
                <dt>Teléfono</dt>
                <dd className="vm-table__num">{formatPhone(client)}</dd>
              </div>
            </div>
            <div className="client-panel__info-row">
              <span className="client-panel__info-icon"><HomeIcon size={16} /></span>
              <div className="client-panel__info-copy">
                <dt>Dirección</dt>
                <dd>{client.address || 'Sin dirección registrada'}</dd>
              </div>
            </div>
            <div className="client-panel__info-row">
              <span className="client-panel__info-icon"><CalendarIcon size={16} /></span>
              <div className="client-panel__info-copy">
                <dt>Registrado</dt>
                <dd>{formatDate(client.createdAt)}</dd>
              </div>
            </div>
          </dl>
        </section>
      )}

      <section className="client-panel__section" aria-label="Mascotas del cliente">
        <div className="client-panel__section-head">
          <h3 className="client-panel__section-title">Mascotas</h3>
          {petsState.status === 'ready' && (
            <span className="client-panel__count">{petsState.items.length}</span>
          )}
        </div>
        {petsState.status === 'loading' ? (
          <div className="client-panel__pets-empty">
            <p className="client-panel__muted">Cargando mascotas…</p>
          </div>
        ) : petsState.status === 'error' ? (
          <div className="clients-alert" role="alert">{petsState.message}</div>
        ) : petsState.items.length > 0 ? (
          <ul className="client-panel__pets-list">
            {petsState.items.map((pet) => (
              <li key={pet.id} className="client-panel__pet-card">
                <span className="client-panel__pet-icon" aria-hidden="true">
                  <PawIcon size={16} />
                </span>
                <div className="client-panel__pet-main">
                  <strong>{pet.name}</strong>
                  <span className="client-panel__pet-detail">{pet.species} · {pet.breed}</span>
                </div>
                <span className="client-panel__pet-code vm-table__num">{pet.code}</span>
              </li>
            ))}
          </ul>
        ) : (
          <div className="client-panel__pets-empty">
            <span className="client-panel__pets-empty-icon" aria-hidden="true">
              <PawIcon size={18} />
            </span>
            <strong>Sin mascotas vinculadas</strong>
            <span>Las mascotas registradas para este cliente aparecerán aquí.</span>
          </div>
        )}
      </section>
    </SidePanel>
  );
}
