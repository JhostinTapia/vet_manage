import { Link } from 'react-router-dom';
import type { BranchRecord } from '../types';

export function BranchList({ branches }: { branches: BranchRecord[] }) {
  return (
    <div className="product-table-wrap">
      <table className="product-table branches-table" aria-label="Sucursales">
        <thead>
          <tr><th>Nombre</th><th>Estado</th><th>Acciones</th></tr>
        </thead>
        <tbody>
          {branches.map((branch) => (
            <tr key={branch.id}>
              <td><strong>{branch.nombre}</strong></td>
              <td><span className={`branch-status ${branch.estado ? 'branch-status--active' : 'branch-status--inactive'}`}>
                {branch.estado ? 'Activa' : 'Inactiva'}
              </span></td>
              <td className="branch-actions">
                <Link className="button button--secondary button--small" to={`/appointments/branches/${encodeURIComponent(branch.id)}`}>Ver ficha</Link>
                <Link className="button button--ghost button--small" to={`/appointments/branches/${encodeURIComponent(branch.id)}/edit`}>Modificar</Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
