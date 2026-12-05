import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/auth-context';
import './clinic-services.css';

// Catálogo de servicios de atención. El listado del catálogo reemplaza el aviso de abajo.
export function ClinicServicesPage() {
  const { hasPermission } = useAuth();

  return (
    <section className="inventory-page clinic-services-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Agenda · Servicios</span>
          <h2>Servicios de atención</h2>
          <p>Servicios con su descripción, estado y sucursales con tarifa.</p>
        </div>
        {hasPermission('services:manage') && (
          <Link className="button button--primary" to="/appointments/clinic-services/new">Nuevo servicio</Link>
        )}
      </div>

      <div className="catalog-card">
        <div className="empty-state">El listado del catálogo de servicios se agrega despues.</div>
      </div>
    </section>
  );
}
