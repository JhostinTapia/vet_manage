import { Link } from 'react-router-dom';
import type { ClinicServiceCatalogItem } from './types';

const formatCurrency = (value: string) =>
  new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' }).format(Number(value));

type Props = {
  services: ClinicServiceCatalogItem[];
  // Muestra la acción Modificar (solo con services:manage).
  canManage?: boolean;
};

export function ClinicServicesTable({ services, canManage = false }: Props) {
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
                  <Link
                    className="button button--secondary service-action"
                    to={`/appointments/clinic-services/${service.id}/edit`}
                    aria-label={`Modificar ${service.nombre}`}
                  >
                    Modificar
                  </Link>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
