import { Link } from 'react-router-dom';
import type { ClinicServiceCatalogItem } from './types';

const formatCurrency = (value: string) =>
  new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' }).format(Number(value));

type Props = {
  services: ClinicServiceCatalogItem[];
  // Muestra las acciones Modificar e Inactivar/Reactivar (solo con services:manage).
  canManage?: boolean;
  onToggleStatus?: (service: ClinicServiceCatalogItem) => void;
  // Servicio cuyo estado se está cambiando, para deshabilitar su botón.
  busyId?: string | null;
};

export function ClinicServicesTable({ services, canManage = false, onToggleStatus, busyId = null }: Props) {
  return (
    <div className="product-table-wrap">
      <table className="product-table clinic-services-table">
        <thead>
          <tr>
            <th>Servicio</th>
            <th>Descripción</th>
            <th>Estado</th>
            <th>Sucursales con tarifa</th>
            {canManage && <th>Acciones</th>}
          </tr>
        </thead>
        <tbody>
          {services.map((service) => (
            <tr key={service.id}>
              <td className="clinic-services-table__name">
                <strong>{service.nombre}</strong>
                <span>Hasta {service.duracionMaximaMin} minutos</span>
              </td>
              <td className="clinic-services-table__description">{service.descripcion}</td>
              <td>
                <span className={`service-status service-status--${service.estado ? 'active' : 'inactive'}`}>
                  {service.estado ? 'Activo' : 'Inactivo'}
                </span>
              </td>
              <td>
                {service.sucursalesConTarifa.length === 0 ? (
                  <span className="service-no-rate">Sin tarifa</span>
                ) : (
                  <ul className="service-branches" aria-label={`Sucursales con tarifa de ${service.nombre}`}>
                    {service.sucursalesConTarifa.map((branch) => (
                      <li key={branch.id}>
                        {branch.nombre} <b>{formatCurrency(branch.importe)}</b>
                      </li>
                    ))}
                  </ul>
                )}
              </td>
              {canManage && (
                <td>
                  <div className="service-actions">
                    <Link
                      className="button button--secondary service-action"
                      to={`/appointments/clinic-services/${service.id}/edit`}
                      aria-label={`Modificar ${service.nombre}`}
                    >
                      Modificar
                    </Link>
                    {onToggleStatus && (
                      <button
                        type="button"
                        className={`button service-action ${service.estado ? 'button--danger-soft' : 'button--success-soft'}`}
                        aria-label={`${service.estado ? 'Inactivar' : 'Reactivar'} ${service.nombre}`}
                        disabled={busyId === service.id}
                        onClick={() => onToggleStatus(service)}
                      >
                        {service.estado ? 'Inactivar' : 'Reactivar'}
                      </button>
                    )}
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
