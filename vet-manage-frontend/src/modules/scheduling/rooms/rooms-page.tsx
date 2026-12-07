import { Link } from 'react-router-dom';
import { useAuth } from '../../auth/auth-context';
import { ROOMS_PATH } from './paths';
import './rooms.css';

// Consultorios y salas de cada sucursal
export function RoomsPage() {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('rooms:manage');

  return (
    <section className="inventory-page rooms-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Agenda · Consultorios</span>
          <h2>Consultorios y salas</h2>
          <p>Consultorios y quirófanos de cada sucursal con su estado.</p>
        </div>
        {canManage && (
          <Link className="button button--primary" to={`${ROOMS_PATH}/new`}>Registrar consultorio</Link>
        )}
      </div>

      <div className="catalog-card">
        <div className="catalog-card__heading">
          <div>
            <h3>Consultorios por sucursal</h3>
            <p>Un consultorio registrado en una sucursal activa queda disponible para agendar citas.</p>
          </div>
        </div>
        <div className="empty-state" role="status">
          <strong>Registra consultorios en las sucursales activas para asignarlos a las citas.</strong>
        </div>
      </div>
    </section>
  );
}
