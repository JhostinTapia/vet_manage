import type { ClinicServiceCatalogItem } from './types';

const formatCurrency = (value: string) =>
  new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD' }).format(Number(value));

export function ClinicServicesTable({ services }: { services: ClinicServiceCatalogItem[] }) {
  return (
    <div className="product-table-wrap">
      <table className="product-table clinic-services-table">
        <thead>
          <tr>
            <th>Servicio</th>
            <th>Descripción</th>
            <th>Estado</th>
            <th>Sucursales con tarifa</th>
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
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
