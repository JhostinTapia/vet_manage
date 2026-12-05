import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { SearchIcon } from '../../../common/components/icons';
import { useToast } from '../../../common/components/toast-context';
import { useAuth } from '../../auth/auth-context';
import { clinicServicesApi } from './clinic-services-api';
import { ClinicServicesTable } from './clinic-services-table';
import { ServiceStatusModal } from './service-status-modal';
import type { ClinicServiceCatalogItem, ClinicServiceStatusFilter } from './types';
import './clinic-services.css';

export const NO_RESULTS_MESSAGE = 'No hay servicios para los filtros seleccionados';

// Catálogo de servicios de atención: búsqueda por nombre y, para quien los gestiona, filtro por estado.
export function ClinicServicesPage() {
  const { hasPermission } = useAuth();
  const { showToast } = useToast();
  const canManage = hasPermission('services:manage');

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<ClinicServiceStatusFilter>('TODOS');
  const [services, setServices] = useState<ClinicServiceCatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [pendingService, setPendingService] = useState<ClinicServiceCatalogItem | null>(null);
  const [submittingStatus, setSubmittingStatus] = useState(false);

  // Espera a que se deje de escribir antes de consultar.
  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      clinicServicesApi
        .list({ nombre: search, estado: canManage ? status : 'ACTIVOS' })
        .then((data) => {
          if (!active) return;
          setServices(data);
          setError('');
        })
        .catch((cause: unknown) => {
          if (active) setError(cause instanceof Error ? cause.message : 'No se pudo cargar el catálogo de servicios.');
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [search, status, canManage, reloadKey]);

  // Inactivar impide reservar el servicio en todas las sucursales; reactivar lo vuelve a ofrecer.
  // En ambos casos se conservan sus citas y tarifas.
  async function confirmStatusChange() {
    if (!pendingService) return;
    const service = pendingService;
    setSubmittingStatus(true);
    try {
      if (service.estado) {
        await clinicServicesApi.inactivate(service.id);
        showToast('Servicio inactivado correctamente', 'success');
      } else {
        await clinicServicesApi.reactivate(service.id);
        showToast('Servicio reactivado correctamente', 'success');
      }
    } catch (cause) {
      showToast(cause instanceof Error ? cause.message : 'No se pudo cambiar el estado del servicio.', 'error');
    } finally {
      setSubmittingStatus(false);
      setPendingService(null);
      setReloadKey((key) => key + 1);
    }
  }

  const filtering = search.trim() !== '' || status !== 'TODOS';

  return (
    <section className="inventory-page clinic-services-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Agenda · Servicios</span>
          <h2>Servicios de atención</h2>
          <p>Servicios con su descripción, estado y sucursales con tarifa.</p>
        </div>
        {canManage && (
          <Link className="button button--primary" to="/appointments/clinic-services/new">Nuevo servicio</Link>
        )}
      </div>

      <div className="catalog-card">
        <div className="catalog-card__heading">
          <div>
            <h3>Catálogo de servicios</h3>
            <p>{canManage ? 'Servicios activos e inactivos en orden alfabético.' : 'Servicios disponibles para reservar.'}</p>
          </div>
        </div>

        <div className="clinic-services-filters">
          <label className="search-field">
            <SearchIcon size={15} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por nombre"
              aria-label="Buscar servicio por nombre"
            />
          </label>
          {canManage && (
            <label className="field clinic-services-filters__status">
              <span>Estado</span>
              <select value={status} onChange={(event) => setStatus(event.target.value as ClinicServiceStatusFilter)}>
                <option value="TODOS">Todos</option>
                <option value="ACTIVOS">Activos</option>
                <option value="INACTIVOS">Inactivos</option>
              </select>
            </label>
          )}
        </div>

        {loading ? (
          <div className="empty-state">Cargando servicios…</div>
        ) : error ? (
          <div className="clinic-services-error" role="alert">{error}</div>
        ) : services.length === 0 ? (
          <div className="empty-state" role="status">
            <strong>{filtering ? NO_RESULTS_MESSAGE : 'Todavía no hay servicios registrados'}</strong>
          </div>
        ) : (
          <ClinicServicesTable
            services={services}
            canManage={canManage}
            onToggleStatus={canManage ? setPendingService : undefined}
            busyId={submittingStatus ? pendingService?.id ?? null : null}
          />
        )}
      </div>

      {pendingService && (
        <ServiceStatusModal
          service={pendingService}
          submitting={submittingStatus}
          onConfirm={() => void confirmStatusChange()}
          onClose={() => setPendingService(null)}
        />
      )}
    </section>
  );
}
