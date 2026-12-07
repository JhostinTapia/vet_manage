import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { schedulingApi } from '../services/scheduling-api';
import type { Branch } from '../types';
import './branches.css';

// Administración de sucursales
export function BranchesPage() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [problem, setProblem] = useState('');

  useEffect(() => {
    let active = true;
    schedulingApi.listBranches()
      .then((items) => {
        if (active) setBranches(items);
      })
      .catch((error: unknown) => {
        if (active) setProblem(error instanceof Error ? error.message : 'No se pudieron consultar las sucursales.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="inventory-page branches-page">
      <div className="page-heading">
        <div>
          <span className="eyebrow">Agenda · Sucursales</span>
          <h2>Sucursales</h2>
          <p>Consulta las sucursales activas y registra una nueva sede.</p>
        </div>
        <Link className="button button--primary" to="/appointments/branches/new">Registrar sucursal</Link>
      </div>

      <div className="catalog-card">
        <div className="catalog-card__heading">
          <div>
            <h3>Sucursales registradas</h3>
            <p>Solo se muestran las disponibles para agendar.</p>
          </div>
        </div>
        {loading ? (
          <div className="empty-state" role="status">Cargando sucursales…</div>
        ) : problem ? (
          <div className="branches-error" role="alert">{problem}</div>
        ) : branches.length === 0 ? (
          <div className="empty-state" role="status"><strong>No hay sucursales registradas</strong></div>
        ) : (
          <div className="product-table-wrap">
            <table className="product-table branches-table" aria-label="Sucursales">
              <thead><tr><th>Nombre</th><th>Estado</th></tr></thead>
              <tbody>
                {branches.map((branch) => (
                  <tr key={branch.id}>
                    <td><strong>{branch.nombre}</strong></td>
                    <td><span className="branch-status">Activa</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
