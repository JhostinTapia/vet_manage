import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../../../common/components/toast-context';
import {
  Avatar,
  ConfirmDialog,
  EmptyState,
  PageHeader,
  SearchInput,
  SegmentedTabs,
  type SegmentedTabOption,
} from '../../../common/ui';
import { useAuth } from '../../auth/auth-context';
import { ClientDeactivateModal } from '../components/client-deactivate-modal';
import { ClientDetailPanel } from '../components/client-detail-panel';
import { ClientStatusTag } from '../components/client-status-tag';
import { formatPhone, IDENTIFICATION_LABELS, UPDATED } from '../form-rules';
import { clientsApi } from '../services/clients-api';
import type { ClientListItem, ClientPage, ClientQuery, ClientStatus, UpdateClientInput } from '../types';
import './clients-page.css';

const SEARCH_VALIDATION_MESSAGE =
  'Ingrese al menos 2 caracteres para buscar por nombre, o el número de cédula (10 dígitos) o de RUC (13 dígitos)';

type StatusFilter = 'ALL' | ClientStatus;
type StatusTarget = 'ACTIVE' | 'INACTIVE';

const STATUS_FILTER_OPTIONS: readonly SegmentedTabOption<StatusFilter>[] = [
  { value: 'ALL', label: 'Todos' },
  { value: 'ACTIVE', label: 'Activos' },
  { value: 'INACTIVE', label: 'Inactivos' },
  { value: 'DEACTIVATED', label: 'De baja' },
];

// Textos del diálogo de confirmación según la acción: inactivar (HU-04) o activar (HU-05).
const STATUS_ACTIONS: Record<StatusTarget, {
  title: string;
  from: ClientStatus;
  description: string;
  success: string;
  failure: string;
}> = {
  INACTIVE: {
    title: 'Inactivar cliente',
    from: 'ACTIVE',
    description:
      'El cliente no podrá ser seleccionado en nuevas transacciones mientras esté inactivo. Su información y los historiales clínicos de sus mascotas se conservarán intactos.',
    success: 'Cliente inactivado correctamente',
    failure: 'No se pudo inactivar al cliente.',
  },
  ACTIVE: {
    title: 'Activar cliente',
    from: 'INACTIVE',
    description:
      'El cliente volverá a estar disponible para agendar citas y otras transacciones de la clínica. Su información y los historiales clínicos de sus mascotas se conservan sin cambios.',
    success: 'Cliente activado correctamente',
    failure: 'No se pudo activar al cliente.',
  },
};

const DEACTIVATED_OK = 'Cliente dado de baja correctamente';

function emptyPage(page: number, pageSize: number): ClientPage {
  return { items: [], total: 0, page, pageSize, totalPages: 0 };
}

export function ClientsPage() {
  const { hasPermission } = useAuth();
  const canCreate = hasPermission('clients:create');
  const canInactivate = hasPermission('clients:inactivate');
  const canActivate = hasPermission('clients:activate');
  const canUpdate = hasPermission('clients:update');
  const canDeactivate = hasPermission('clients:deactivate');
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [query, setQuery] = useState<ClientQuery>({ page: 1, pageSize: 20 });
  const [result, setResult] = useState<ClientPage>(emptyPage(1, 20));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<{ client: ClientListItem; targetStatus: StatusTarget } | null>(null);
  const [deactivatingClient, setDeactivatingClient] = useState<ClientListItem | null>(null);
  const [submittingStatus, setSubmittingStatus] = useState(false);

  useEffect(() => {
    let cancelled = false;

    clientsApi
      .list(query)
      .then((page) => {
        if (cancelled) return;
        setResult(page);
      })
      .catch((cause: unknown) => {
        if (cancelled) return;
        setResult(emptyPage(query.page ?? 1, query.pageSize ?? 20));
        setError(cause instanceof Error ? cause.message : 'No se pudo cargar la lista de clientes.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [query]);

  const totalPages = Math.max(1, result.totalPages || Math.ceil(result.total / result.pageSize));
  const selectedClient = selectedClientId
    ? (result.items.find((item) => item.id === selectedClientId) ?? null)
    : null;
  const hasSearchTerm = search.trim().length > 0 || Boolean(query.search);

  function request(changes: Partial<ClientQuery>, resetPage: boolean) {
    setLoading(true);
    setError(null);
    setQuery((current) => ({
      ...current,
      ...changes,
      ...(resetPage ? { page: 1 } : {}),
    }));
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const term = search.trim();
    if (term.length > 0 && term.length < 2) {
      setValidationError(SEARCH_VALIDATION_MESSAGE);
      return;
    }
    setValidationError(null);
    request({ search: term || undefined }, true);
  }

  function clearSearch() {
    setSearch('');
    setValidationError(null);
    request({ search: undefined }, true);
  }

  function changeStatusFilter(next: StatusFilter) {
    setSelectedClientId(null);
    request({ status: next === 'ALL' ? undefined : next }, true);
  }

  async function confirmStatusChange() {
    if (!pendingAction) return;
    const { client: target, targetStatus } = pendingAction;
    const texts = STATUS_ACTIONS[targetStatus];
    setSubmittingStatus(true);

    try {
      if (targetStatus === 'ACTIVE') await clientsApi.activate(target.id);
      else await clientsApi.inactivate(target.id);

      if (query.status) {
        const refreshed = await clientsApi.list(query);
        setResult(refreshed);
        setSelectedClientId(null);
      } else {
        setResult((current) => ({
          ...current,
          items: current.items.map((item) => (item.id === target.id ? { ...item, status: targetStatus } : item)),
        }));
      }
      showToast(texts.success, 'success');
      setPendingAction(null);
    } catch (cause: unknown) {
      showToast(cause instanceof Error ? cause.message : texts.failure, 'error');
      setPendingAction(null);
    } finally {
      setSubmittingStatus(false);
    }
  }

  // Guarda la edición desde el panel; si la API la rechaza, el error vuelve al formulario para resaltar los campos.
  async function saveClient(clientId: string, input: UpdateClientInput) {
    const updated = await clientsApi.update(clientId, input);
    setResult((current) => ({
      ...current,
      items: current.items.map((item) =>
        item.id === updated.id
          ? {
              ...item,
              firstName: updated.firstName,
              lastName: updated.lastName,
              email: updated.email,
              phoneCountryCode: updated.phoneCountryCode,
              phone: updated.phone,
              address: updated.address,
            }
          : item,
      ),
    }));
    showToast(UPDATED, 'success');
  }

  // Baja definitiva (HU-03). Si la API la rechaza, el error se muestra en el diálogo, que sigue abierto.
  async function deactivateClient(reason: string) {
    if (!deactivatingClient) return;
    const target = deactivatingClient;
    const deactivated = await clientsApi.deactivate(target.id, reason);

    try {
      setResult(await clientsApi.list(query));
    } catch {
      setResult((current) => ({
        ...current,
        items: current.items.map((item) =>
          item.id === target.id
            ? {
                ...item,
                status: 'DEACTIVATED',
                deactivatedAt: deactivated.deactivatedAt,
                deactivationReason: deactivated.deactivationReason,
              }
            : item,
        ),
      }));
    }

    if (query.status && query.status !== 'DEACTIVATED') {
      setSelectedClientId(null);
    }
    setDeactivatingClient(null);
    showToast(DEACTIVATED_OK, 'success');
  }

  const pendingTexts = pendingAction ? STATUS_ACTIONS[pendingAction.targetStatus] : null;

  return (
    <section className="clients-page vm-scope">
      <PageHeader
        breadcrumb="Atención / Clientes"
        title="Clientes"
        description="Propietarios de las mascotas atendidas en la clínica."
        actions={
          canCreate ? (
            <Link className="vm-btn vm-btn--primary" to="/clients/new">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
              Registrar cliente
            </Link>
          ) : undefined
        }
      />

      <div className="vm-card">
        <div className="clients-toolbar">
          <form className="clients-toolbar__search" onSubmit={submitSearch}>
            <SearchInput
              label="Buscar clientes"
              value={search}
              placeholder="Buscar por cédula, RUC, nombre o apellido"
              onChange={(value) => {
                setSearch(value);
                setValidationError(null);
                if (value === '' && query.search) {
                  request({ search: undefined }, true);
                }
              }}
            />
            <button className="vm-btn vm-btn--secondary" type="submit">
              Buscar
            </button>
            {hasSearchTerm && (
              <button className="vm-btn vm-btn--secondary" type="button" onClick={clearSearch}>
                Limpiar
              </button>
            )}
          </form>

          <SegmentedTabs
            ariaLabel="Filtrar por estado"
            value={query.status ?? 'ALL'}
            onChange={changeStatusFilter}
            options={STATUS_FILTER_OPTIONS}
          />
        </div>

        {validationError && (
          <div className="clients-toolbar__notice">
            <div className="clients-alert" role="alert">{validationError}</div>
          </div>
        )}

        {loading ? (
          <div className="clients-state">Cargando clientes…</div>
        ) : error ? (
          <div className="clients-state">
            <div className="clients-alert" role="alert">{error}</div>
          </div>
        ) : result.items.length === 0 ? (
          <EmptyState
            title="No se encontraron clientes registrados con el criterio ingresado"
            action={
              canCreate ? (
                <Link className="vm-btn vm-btn--secondary" to="/clients/new">
                  Registrar nuevo cliente
                </Link>
              ) : undefined
            }
          />
        ) : (
          <div className="vm-table-wrap">
            <table className="vm-table clients-table" aria-label="Clientes">
              <thead>
                <tr>
                  <th scope="col">Cliente</th>
                  <th scope="col">Identificación</th>
                  <th scope="col">Teléfono</th>
                  <th scope="col">Estado</th>
                  <th scope="col" className="vm-table__actions-col">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((client) => {
                  const fullName = `${client.firstName} ${client.lastName}`;
                  const muted = client.status === 'DEACTIVATED';
                  return (
                    <tr
                      key={client.id}
                      className="vm-table__row--clickable"
                      onClick={() => setSelectedClientId(client.id)}
                    >
                      <th scope="row">
                        <div className="clients-cell__person">
                          <Avatar name={fullName} muted={muted} />
                          <div className="clients-cell__text">
                            <span className={`clients-cell__name${muted ? ' clients-cell__name--muted' : ''}`}>
                              {fullName}
                            </span>
                            <span className="clients-cell__sub">{client.email}</span>
                          </div>
                        </div>
                      </th>
                      <td>
                        <div className="clients-cell__text">
                          <span className="vm-table__num">{client.identification}</span>
                          <span className="clients-cell__sub">{IDENTIFICATION_LABELS[client.identificationType]}</span>
                        </div>
                      </td>
                      <td className="vm-table__num">{formatPhone(client)}</td>
                      <td>
                        <ClientStatusTag status={client.status} />
                      </td>
                      <td className="vm-table__actions-col">
                        <button
                          type="button"
                          className="vm-btn vm-btn--secondary vm-btn--sm"
                          aria-label={`Ver detalle de ${fullName}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            setSelectedClientId(client.id);
                          }}
                        >
                          Ver
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="clients-pagination">
          <span>{result.total} clientes</span>
          <div className="clients-pagination__controls">
            <button
              className="vm-btn vm-btn--secondary vm-btn--sm"
              type="button"
              disabled={loading || result.page <= 1}
              onClick={() => request({ page: (query.page ?? 1) - 1 }, false)}
            >
              Anterior
            </button>
            <span className="clients-pagination__page">
              Página {result.page} de {totalPages}
            </span>
            <button
              className="vm-btn vm-btn--secondary vm-btn--sm"
              type="button"
              disabled={loading || result.page >= totalPages}
              onClick={() => request({ page: (query.page ?? 1) + 1 }, false)}
            >
              Siguiente
            </button>
          </div>
        </div>
      </div>

      <ClientDetailPanel
        client={selectedClient}
        permissions={{ canUpdate, canInactivate, canActivate, canDeactivate }}
        onEdit={saveClient}
        onStatusChange={(client, targetStatus) => setPendingAction({ client, targetStatus })}
        onDeactivate={(client) => setDeactivatingClient(client)}
        onClose={() => setSelectedClientId(null)}
      />

      {deactivatingClient && (
        <ClientDeactivateModal
          client={deactivatingClient}
          onConfirm={deactivateClient}
          onCancel={() => setDeactivatingClient(null)}
        />
      )}

      {pendingAction && pendingTexts && (
        <ConfirmDialog
          open
          title={pendingTexts.title}
          tone="primary"
          confirmLabel="Confirmar"
          submitting={submittingStatus}
          onConfirm={() => void confirmStatusChange()}
          onCancel={() => setPendingAction(null)}
        >
          <div className="clients-dialog__summary">
            <div className="clients-dialog__client">
              <strong>{pendingAction.client.firstName} {pendingAction.client.lastName}</strong>
              <span>{pendingAction.client.email}</span>
            </div>
            <div className="clients-dialog__transition">
              <ClientStatusTag status={pendingTexts.from} />
              <span className="clients-dialog__arrow" aria-hidden="true">→</span>
              <ClientStatusTag status={pendingAction.targetStatus} />
            </div>
          </div>
          <p className="clients-dialog__description">{pendingTexts.description}</p>
        </ConfirmDialog>
      )}
    </section>
  );
}
